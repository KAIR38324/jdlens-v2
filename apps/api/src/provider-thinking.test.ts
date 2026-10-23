import assert from 'node:assert/strict';
import test from 'node:test';
import { Agent, MockAgent } from 'undici';
import { OpenAiCompatibleProvider } from './provider.js';
import { AiM2Service } from './ai-m2.js';
import { ContractValidator } from './contracts.js';
import { ApiError } from './errors.js';

test('only an explicit extraction request on official DeepSeek Flash disables default thinking', async (t) => {
  const mock = new MockAgent();
  mock.disableNetConnect();
  const seen: Array<Record<string, unknown>> = [];
  for (const origin of ['https://api.deepseek.com', 'https://other.example.com']) {
    mock.get(origin).intercept({ path: '/chat/completions', method: 'POST' }).reply(options => {
      const body = JSON.parse(String(options.body)) as Record<string, unknown>;
      seen.push(body);
      const data = body.stream ? 'data: '+JSON.stringify({choices:[{delta:{content:JSON.stringify({ok:true})}}]})+'\n\ndata: [DONE]\n\n' : JSON.stringify({choices:[{message:{content:JSON.stringify({ok:true})}}]});
      return {statusCode:200,data};
    }).persist();
  }
  t.mock.method(Agent.prototype, 'dispatch', function (options: Parameters<Agent['dispatch']>[0], handler: Parameters<Agent['dispatch']>[1]) {
    void (async () => {
      let body = '';
      if (typeof options.body === 'string') body = options.body;
      else if (options.body) for await (const chunk of options.body as AsyncIterable<Uint8Array>) body += Buffer.from(chunk).toString('utf8');
      mock.get(new URL(String(options.origin)).origin).dispatch({...options, body}, handler);
    })().catch(error => handler.onError?.(error));
    return true;
  });
  const provider = new OpenAiCompatibleProvider({ lookupAll: async () => [{address: '8.8.8.8', family: 4}] });
  try {
    for (const [providerId, model, baseUrl, disableThinking, expected] of [
      ['deepseek', 'deepseek-flash', 'https://api.deepseek.com', true, true],
      ['deepseek', 'deepseek-flash', 'https://api.deepseek.com', false, false],
      ['custom', 'deepseek-flash', 'https://api.deepseek.com', true, false],
      ['deepseek', 'another-model', 'https://api.deepseek.com', true, false],
      ['deepseek', 'deepseek-flash', 'https://other.example.com', true, false],
    ] as const) {
      const request = {provider: {providerId, model, baseUrl},apiKey:'synthetic-key',messages:[{role:'user' as const,content:'Return JSON.'}],signal:AbortSignal.timeout(5000),...(disableThinking ? {disableThinking:true as const} : {})};
      assert.deepEqual((await provider.generateJson(request)).value, {ok: true});
      assert.deepEqual(seen.at(-1)!.thinking, expected ? {type:'disabled'} : undefined);
      assert.equal(seen.at(-1)!.disableThinking, undefined, 'internal preference is never a wire field');
    }
    let completed = false;
    for await (const event of provider.streamJson({provider:{providerId:'deepseek',model:'deepseek-flash'},apiKey:'synthetic-key',messages:[{role:'user',content:'Return JSON.'}],signal:AbortSignal.timeout(5000),disableThinking:true})) {
      if (event.type === 'completed') { assert.deepEqual(event.result.value,{ok:true}); completed = true; }
    }
    assert.equal(completed,true);
    assert.deepEqual(seen.at(-1)!.thinking,{type:'disabled'});
  } finally { await mock.close(); }
});

test('only resume extraction supplies the internal non-thinking preference', async () => {
  const seen: unknown[] = [];
  const service = new AiM2Service(new ContractValidator(), {generateJson: async request => {
    seen.push(Reflect.get(request,'disableThinking'));
    throw new ApiError('PROVIDER_UNAVAILABLE');
  }});
  const request = {provider:{providerId:'deepseek',model:'deepseek-flash'},outputLanguage:'zh-CN',input:{blocks:[]}};
  for (const capability of ['API-04','API-06'] as const) {
    await assert.rejects(service.run(capability,request,'synthetic-key',new AbortController().signal), e=>e instanceof ApiError && e.code==='PROVIDER_UNAVAILABLE');
  }
  assert.deepEqual(seen,[true,undefined]);
});
