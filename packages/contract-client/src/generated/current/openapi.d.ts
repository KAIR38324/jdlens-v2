/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface paths {
    "/api/v2/ai/connections:test": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-01 */
        post: operations["api01"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/resume-fields:assist": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-02 */
        post: operations["api02"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/files/resumes:parse": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-03 */
        post: operations["api03"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/resumes:structure": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-04 */
        post: operations["api04"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/web/jds:fetch": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-05 */
        post: operations["api05"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/jds:analyze": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-06 */
        post: operations["api06"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/matches:report": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-07 */
        post: operations["api07"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/resumes:rewrite": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-08 */
        post: operations["api08"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/interview/questions:generate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-09 */
        post: operations["api09"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/interview/self-intros:generate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-10 */
        post: operations["api10"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/interview/turns:next": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-11 */
        post: operations["api11"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/interview/reports:generate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-12 */
        post: operations["api12"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Process liveness */
        get: operations["healthLive"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/ready": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Contract and component readiness */
        get: operations["healthReady"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v2/ai/resumes:compose": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** API-13 optional direction suggestions or selected-facts rewrite */
        post: operations["api13"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        PartialDate: components["schemas"]["PartialDate.schema"];
        ExperienceYearsRange: components["schemas"]["ExperienceYearsRange.schema"];
        SalaryRange: components["schemas"]["SalaryRange.schema"];
        EntityMeta: components["schemas"]["EntityMeta.schema"];
        Warning: components["schemas"]["Warning.schema"];
        Usage: components["schemas"]["Usage.schema"];
        ErrorDetail: components["schemas"]["ErrorDetail.schema"];
        ErrorObject: components["schemas"]["ErrorObject.schema"];
        ErrorEnvelope: components["schemas"]["ErrorEnvelope.schema"];
        SuccessEnvelope: components["schemas"]["SuccessEnvelope.schema"];
        StreamProgress: components["schemas"]["StreamProgress.schema"];
        StreamEvent: components["schemas"]["StreamEvent.schema"];
        EvidenceRef: components["schemas"]["EvidenceRef.schema"];
        ProviderInvocation: components["schemas"]["ProviderInvocation.schema"];
        ResumeContent: components["schemas"]["ResumeContent.schema"];
        ResumePresentation: components["schemas"]["ResumePresentation.schema"];
        TemplateDescriptor: components["schemas"]["TemplateDescriptor.schema"];
        LayoutIssue: components["schemas"]["LayoutIssue.schema"];
        Resume: components["schemas"]["Resume.schema"];
        ResumeVariant: components["schemas"]["ResumeVariant.schema"];
        JdFieldEvidence: components["schemas"]["JdFieldEvidence.schema"];
        JdAnalysisFieldEvidence: components["schemas"]["JdAnalysisFieldEvidence.schema"];
        JD: components["schemas"]["JD.schema"];
        ApplicationEvent: components["schemas"]["ApplicationEvent.schema"];
        Application: components["schemas"]["Application.schema"];
        Question: components["schemas"]["Question.schema"];
        SelfIntroDraft: components["schemas"]["SelfIntroDraft.schema"];
        MockInterviewTurn: components["schemas"]["MockInterviewTurn.schema"];
        MockInterviewSession: components["schemas"]["MockInterviewSession.schema"];
        Activity: components["schemas"]["Activity.schema"];
        ViewConfig: components["schemas"]["ViewConfig.schema"];
        BackupPackage: components["schemas"]["BackupPackage.schema"];
        AIProviderConfigPublic: components["schemas"]["AIProviderConfigPublic.schema"];
        WizardDraft: components["schemas"]["WizardDraft.schema"];
        ImportTask: components["schemas"]["ImportTask.schema"];
        MatchTask: components["schemas"]["MatchTask.schema"];
        AiTaskState: components["schemas"]["AiTaskState.schema"];
        ExtensionHandoff: components["schemas"]["ExtensionHandoff.schema"];
        CapturePayload: components["schemas"]["CapturePayload.schema"];
        ConflictRecord: components["schemas"]["ConflictRecord.schema"];
        HealthStatus: components["schemas"]["HealthStatus.schema"];
        ConnectionTestRequest: components["schemas"]["ConnectionTestRequest.schema"];
        ConnectionTestResult: components["schemas"]["ConnectionTestResult.schema"];
        ResumeFieldAssistRequest: components["schemas"]["ResumeFieldAssistRequest.schema"];
        ResumeFieldAssistResult: components["schemas"]["ResumeFieldAssistResult.schema"];
        FileParseOptions: components["schemas"]["FileParseOptions.schema"];
        FileParseRequest: components["schemas"]["FileParseRequest.schema"];
        TextBlock: components["schemas"]["TextBlock.schema"];
        FileParseResult: components["schemas"]["FileParseResult.schema"];
        ResumeStructureRequest: components["schemas"]["ResumeStructureRequest.schema"];
        ResumeStructureResult: components["schemas"]["ResumeStructureResult.schema"];
        JdFetchRequest: components["schemas"]["JdFetchRequest.schema"];
        JdFetchResult: components["schemas"]["JdFetchResult.schema"];
        JdAnalyzeRequest: components["schemas"]["JdAnalyzeRequest.schema"];
        JdAnalysisResult: components["schemas"]["JdAnalysisResult.schema"];
        MatchReportRequest: components["schemas"]["MatchReportRequest.schema"];
        MatchReport: components["schemas"]["MatchReport.schema"];
        ResumeRewriteRequest: components["schemas"]["ResumeRewriteRequest.schema"];
        ChangeProposal: components["schemas"]["ChangeProposal.schema"];
        ResumeRewriteResult: components["schemas"]["ResumeRewriteResult.schema"];
        QuestionGenerateRequest: components["schemas"]["QuestionGenerateRequest.schema"];
        QuestionGenerateResult: components["schemas"]["QuestionGenerateResult.schema"];
        SelfIntroGenerateRequest: components["schemas"]["SelfIntroGenerateRequest.schema"];
        SelfIntroGenerateResult: components["schemas"]["SelfIntroGenerateResult.schema"];
        InterviewNextTurnRequest: components["schemas"]["InterviewNextTurnRequest.schema"];
        InterviewNextTurnResult: components["schemas"]["InterviewNextTurnResult.schema"];
        InterviewReportRequest: components["schemas"]["InterviewReportRequest.schema"];
        InterviewReportResult: components["schemas"]["InterviewReportResult.schema"];
        API01SuccessResponse: components["schemas"]["API01SuccessResponse.schema"];
        API02SuccessResponse: components["schemas"]["API02SuccessResponse.schema"];
        API02PartialData: components["schemas"]["API02PartialData.schema"];
        API02StreamProgress: components["schemas"]["API02StreamProgress.schema"];
        API02StreamEvent: components["schemas"]["API02StreamEvent.schema"];
        API03SuccessResponse: components["schemas"]["API03SuccessResponse.schema"];
        API04SuccessResponse: components["schemas"]["API04SuccessResponse.schema"];
        API04PartialData: components["schemas"]["API04PartialData.schema"];
        API04StreamProgress: components["schemas"]["API04StreamProgress.schema"];
        API04StreamEvent: components["schemas"]["API04StreamEvent.schema"];
        API05SuccessResponse: components["schemas"]["API05SuccessResponse.schema"];
        API06SuccessResponse: components["schemas"]["API06SuccessResponse.schema"];
        API06PartialData: components["schemas"]["API06PartialData.schema"];
        API06StreamProgress: components["schemas"]["API06StreamProgress.schema"];
        API06StreamEvent: components["schemas"]["API06StreamEvent.schema"];
        API07SuccessResponse: components["schemas"]["API07SuccessResponse.schema"];
        API07PartialData: components["schemas"]["API07PartialData.schema"];
        API07StreamProgress: components["schemas"]["API07StreamProgress.schema"];
        API07StreamEvent: components["schemas"]["API07StreamEvent.schema"];
        API08SuccessResponse: components["schemas"]["API08SuccessResponse.schema"];
        API08PartialData: components["schemas"]["API08PartialData.schema"];
        API08StreamProgress: components["schemas"]["API08StreamProgress.schema"];
        API08StreamEvent: components["schemas"]["API08StreamEvent.schema"];
        API09SuccessResponse: components["schemas"]["API09SuccessResponse.schema"];
        API09PartialData: components["schemas"]["API09PartialData.schema"];
        API09StreamProgress: components["schemas"]["API09StreamProgress.schema"];
        API09StreamEvent: components["schemas"]["API09StreamEvent.schema"];
        API10SuccessResponse: components["schemas"]["API10SuccessResponse.schema"];
        API10PartialData: components["schemas"]["API10PartialData.schema"];
        API10StreamProgress: components["schemas"]["API10StreamProgress.schema"];
        API10StreamEvent: components["schemas"]["API10StreamEvent.schema"];
        API11SuccessResponse: components["schemas"]["API11SuccessResponse.schema"];
        API11PartialData: components["schemas"]["API11PartialData.schema"];
        API11StreamProgress: components["schemas"]["API11StreamProgress.schema"];
        API11StreamEvent: components["schemas"]["API11StreamEvent.schema"];
        API12SuccessResponse: components["schemas"]["API12SuccessResponse.schema"];
        API12PartialData: components["schemas"]["API12PartialData.schema"];
        API12StreamProgress: components["schemas"]["API12StreamProgress.schema"];
        API12StreamEvent: components["schemas"]["API12StreamEvent.schema"];
        ResumeAssemblyDirection: components["schemas"]["ResumeAssemblyDirection.schema"];
        ResumeAssemblySource: components["schemas"]["ResumeAssemblySource.schema"];
        ResumeAssemblyItemLocator: components["schemas"]["ResumeAssemblyItemLocator.schema"];
        ResumeAssemblyLocator: components["schemas"]["ResumeAssemblyLocator.schema"];
        ResumeAssemblyItemBinding: components["schemas"]["ResumeAssemblyItemBinding.schema"];
        ResumeAssemblySelection: components["schemas"]["ResumeAssemblySelection.schema"];
        ResumeAssemblyFieldMapping: components["schemas"]["ResumeAssemblyFieldMapping.schema"];
        ResumeAssemblyAllowedTarget: components["schemas"]["ResumeAssemblyAllowedTarget.schema"];
        ResumeAssemblyEvidenceRef: components["schemas"]["ResumeAssemblyEvidenceRef.schema"];
        ResumeAssemblyCreationMeta: components["schemas"]["ResumeAssemblyCreationMeta.schema"];
        CustomResume: components["schemas"]["CustomResume.schema"];
        ResumeComposeRequest: components["schemas"]["ResumeComposeRequest.schema"];
        ResumeAssemblySuggestion: components["schemas"]["ResumeAssemblySuggestion.schema"];
        ResumeAssemblyProposal: components["schemas"]["ResumeAssemblyProposal.schema"];
        ResumeAssemblyQuestion: components["schemas"]["ResumeAssemblyQuestion.schema"];
        ResumeComposeResult: components["schemas"]["ResumeComposeResult.schema"];
        API13SuccessResponse: components["schemas"]["API13SuccessResponse.schema"];
        ResumeAssemblyRequestIdentity: components["schemas"]["ResumeAssemblyRequestIdentity.schema"];
        ResumeAssemblyCommit: components["schemas"]["ResumeAssemblyCommit.schema"];
        ResumeAssemblyTask: components["schemas"]["ResumeAssemblyTask.schema"];
        /** ProviderInvocation */
        "ProviderInvocation.schema": {
            /** @enum {unknown} */
            providerId: "kimi" | "deepseek" | "qwen" | "glm" | "custom" | "unknown";
            /** Format: uri */
            baseUrl?: string;
            model: string;
            parameters?: {
                [key: string]: string | number | boolean | null;
            };
        } & unknown;
        /** ConnectionTestRequest */
        "ConnectionTestRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            probe?: {
                requireJson: boolean;
                requireStreaming: boolean;
            };
        };
        /** Warning */
        "Warning.schema": {
            /** @enum {unknown} */
            code: "PARSE_FILE_ORDER_UNCERTAIN" | "CONTEXT_TRUNCATED" | "CAPABILITY_DEGRADED" | "FETCH_CONTENT_LOW_CONFIDENCE" | "STRUCTURE_PARTIAL" | "FACT_ITEM_DROPPED" | "PROVIDER_CAPABILITY_LIMITED" | "USAGE_UNAVAILABLE" | "PARTIAL_RESULT" | "NORMALIZATION_APPLIED";
            message: string;
            /** @enum {unknown} */
            severity: "info" | "warning" | "review_required";
            path?: string | null;
            action?: string | null;
        };
        /** ConnectionTestResult */
        "ConnectionTestResult.schema": {
            providerId: string;
            model: string;
            latencyMs: number;
            capabilities: ("json" | "streaming" | "long-context" | "unknown")[];
            diagnosticWarnings: components["schemas"]["Warning.schema"][];
        };
        /** Usage */
        "Usage.schema": {
            inputTokens: number;
            outputTokens: number;
            totalTokens: number;
        };
        /** API01SuccessResponse */
        "API01SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["ConnectionTestResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** ErrorDetail */
        "ErrorDetail.schema": {
            path?: string | null;
            reason: string;
            limit?: number | string | null;
            stage?: string | null;
            upstreamCategory?: string | null;
            upstreamStatusClass?: ("4xx" | "5xx" | "timeout" | "tls" | "dns" | "connection" | "content-type" | "too-large" | "unknown") | null;
            retryAfterSeconds?: number | null;
        };
        /** ErrorObject */
        "ErrorObject.schema": {
            code: string;
            message: string;
            retryable: boolean;
            details: components["schemas"]["ErrorDetail.schema"][];
        };
        /** ErrorEnvelope */
        "ErrorEnvelope.schema": {
            /** Format: uuid */
            requestId: string;
            error: components["schemas"]["ErrorObject.schema"];
        };
        /** ResumeFieldAssistRequest */
        "ResumeFieldAssistRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                fieldPath: string;
                currentValue: string;
                factualContext: {
                    /** Format: uuid */
                    entityId: string;
                    itemId: string | null;
                    fieldPath: string;
                    text: string;
                }[];
                instruction: string;
            };
        };
        /** EvidenceRef */
        "EvidenceRef.schema": {
            /** @enum {unknown} */
            entityType: "resume" | "resumeVariant" | "jd" | "application" | "question" | "selfIntro" | "interviewTurn" | "sourceText" | "unknown";
            /** Format: uuid */
            entityId: string;
            itemId?: string | null;
            fieldPath: string;
            quote?: string | null;
            range?: {
                start: number;
                end: number;
                /** @constant */
                unit: "unicodeCodePoint";
            } | null;
        } | {
            quote: unknown;
        } | {
            range: unknown;
        };
        /** ResumeFieldAssistResult */
        "ResumeFieldAssistResult.schema": {
            candidates: {
                /** Format: uuid */
                candidateId: string;
                text: string;
                evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
                /** @enum {unknown} */
                evidenceLevel: "E1" | "E2" | "E3" | "unknown";
                rationale: string;
                warnings: components["schemas"]["Warning.schema"][];
            }[];
            missingQuestions: string[];
        };
        /** API02SuccessResponse */
        "API02SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["ResumeFieldAssistResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** FileParseOptions */
        "FileParseOptions.schema": {
            preserveCoordinates?: boolean;
            includeStyleHints?: boolean;
            /** @enum {unknown} */
            languageHint?: "zh-CN" | "en-US" | "mixed" | "unknown";
        };
        /** TextBlock */
        "TextBlock.schema": {
            /** Format: uuid */
            blockId: string;
            blockIndex: number;
            pageNumber: number | null;
            text: string;
            bbox?: {
                x: number;
                y: number;
                width: number;
                height: number;
            } | null;
            styleHints?: string[];
            confidence: number;
            warnings: components["schemas"]["Warning.schema"][];
        };
        /** FileParseResult */
        "FileParseResult.schema": {
            /** @enum {unknown} */
            mediaType: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            sizeBytes: number;
            pageCount: number | null;
            blocks: components["schemas"]["TextBlock.schema"][];
            warnings: components["schemas"]["Warning.schema"][];
        };
        /** API03SuccessResponse */
        "API03SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["FileParseResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** ResumeStructureRequest */
        "ResumeStructureRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                blocks: components["schemas"]["TextBlock.schema"][];
                userHints?: string;
            };
        };
        /** PartialDate */
        "PartialDate.schema": {
            year: number;
            month?: number;
            day?: number;
        } & unknown;
        /** ResumeContent */
        "ResumeContent.schema": {
            basics: {
                fullName: string;
                headline?: string;
                email?: string | null;
                phone?: string | null;
                location?: string | null;
                summary: string;
                links?: {
                    label: string;
                    /** Format: uri */
                    url: string;
                }[];
            };
            targetRoles?: string[];
            work: {
                /** Format: uuid */
                itemId: string;
                title: string;
                subtitle?: string;
                startDate?: components["schemas"]["PartialDate.schema"] | null;
                endDate?: components["schemas"]["PartialDate.schema"] | null;
                current?: boolean;
                bullets: string[];
                keywords?: string[];
                details?: {
                    [key: string]: string | number | boolean | null;
                };
            }[];
            projects: {
                /** Format: uuid */
                itemId: string;
                title: string;
                subtitle?: string;
                startDate?: components["schemas"]["PartialDate.schema"] | null;
                endDate?: components["schemas"]["PartialDate.schema"] | null;
                current?: boolean;
                bullets: string[];
                keywords?: string[];
                details?: {
                    [key: string]: string | number | boolean | null;
                };
            }[];
            education: {
                /** Format: uuid */
                itemId: string;
                title: string;
                subtitle?: string;
                startDate?: components["schemas"]["PartialDate.schema"] | null;
                endDate?: components["schemas"]["PartialDate.schema"] | null;
                current?: boolean;
                bullets: string[];
                keywords?: string[];
                details?: {
                    [key: string]: string | number | boolean | null;
                };
            }[];
            skills: {
                /** Format: uuid */
                itemId: string;
                title: string;
                subtitle?: string;
                startDate?: components["schemas"]["PartialDate.schema"] | null;
                endDate?: components["schemas"]["PartialDate.schema"] | null;
                current?: boolean;
                bullets: string[];
                keywords?: string[];
                details?: {
                    [key: string]: string | number | boolean | null;
                };
            }[];
            certifications?: {
                /** Format: uuid */
                itemId: string;
                title: string;
                subtitle?: string;
                startDate?: components["schemas"]["PartialDate.schema"] | null;
                endDate?: components["schemas"]["PartialDate.schema"] | null;
                current?: boolean;
                bullets: string[];
                keywords?: string[];
                details?: {
                    [key: string]: string | number | boolean | null;
                };
            }[];
            awards?: {
                /** Format: uuid */
                itemId: string;
                title: string;
                subtitle?: string;
                startDate?: components["schemas"]["PartialDate.schema"] | null;
                endDate?: components["schemas"]["PartialDate.schema"] | null;
                current?: boolean;
                bullets: string[];
                keywords?: string[];
                details?: {
                    [key: string]: string | number | boolean | null;
                };
            }[];
            languages?: {
                /** Format: uuid */
                itemId: string;
                title: string;
                subtitle?: string;
                startDate?: components["schemas"]["PartialDate.schema"] | null;
                endDate?: components["schemas"]["PartialDate.schema"] | null;
                current?: boolean;
                bullets: string[];
                keywords?: string[];
                details?: {
                    [key: string]: string | number | boolean | null;
                };
            }[];
            customSections?: {
                /** Format: uuid */
                sectionId: string;
                title: string;
                items: {
                    /** Format: uuid */
                    itemId: string;
                    title: string;
                    subtitle?: string;
                    startDate?: components["schemas"]["PartialDate.schema"] | null;
                    endDate?: components["schemas"]["PartialDate.schema"] | null;
                    current?: boolean;
                    bullets: string[];
                    keywords?: string[];
                    details?: {
                        [key: string]: string | number | boolean | null;
                    };
                }[];
            }[];
        };
        /** ResumeStructureResult */
        "ResumeStructureResult.schema": {
            draft: components["schemas"]["ResumeContent.schema"];
            fieldEvidence: components["schemas"]["EvidenceRef.schema"][];
            confidence: number;
            warnings: components["schemas"]["Warning.schema"][];
            unclassifiedFragments: {
                /** Format: uuid */
                fragmentId: string;
                text: string;
                sourceBlockIds: string[];
            }[];
        };
        /** API04SuccessResponse */
        "API04SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["ResumeStructureResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** JdFetchRequest */
        "JdFetchRequest.schema": {
            /** Format: uri */
            url: string;
        };
        /** JdFetchResult */
        "JdFetchResult.schema": {
            /** Format: uri */
            requestedUrl: string;
            /** Format: uri */
            finalUrl: string;
            canonicalUrl: string | null;
            titleCandidates: string[];
            text: string;
            contentType: string;
            /** Format: date-time */
            fetchedAt: string;
            redirectCount: number;
            warnings: components["schemas"]["Warning.schema"][];
        };
        /** API05SuccessResponse */
        "API05SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["JdFetchResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** ExperienceYearsRange */
        "ExperienceYearsRange.schema": {
            minimumYears: number | null;
            maximumYears: number | null;
            rawText: string | null;
        } | {
            minimumYears: number;
        } | {
            maximumYears: number;
        } | {
            rawText: string;
        };
        /** JdAnalyzeRequest */
        "JdAnalyzeRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                jd: {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    company: string;
                    rawText: string;
                    responsibilities?: string[];
                    requirements?: string[];
                    preferredQualifications?: string[];
                    hardSkills?: string[];
                    softSkills?: string[];
                    education?: string[];
                    experienceYears?: components["schemas"]["ExperienceYearsRange.schema"] | null;
                    languageRequirements?: string[];
                    keywords?: string[];
                };
                confirmedFields: {
                    [key: string]: string | number | boolean | null;
                };
            };
        };
        /** JdAnalysisFieldEvidence */
        "JdAnalysisFieldEvidence.schema": {
            fieldPath: string;
            value?: unknown;
            confidence: number;
            /** @enum {unknown} */
            source: "extracted" | "inferred" | "unavailable" | "unknown";
            evidenceText?: string | null;
            evidenceRange?: {
                start: number;
                end: number;
                /** @constant */
                unit: "unicodeCodePoint";
            } | null;
            unavailable: boolean;
        };
        /** JdAnalysisResult */
        "JdAnalysisResult.schema": {
            title: components["schemas"]["JdAnalysisFieldEvidence.schema"];
            company: components["schemas"]["JdAnalysisFieldEvidence.schema"];
            responsibilities: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
            requirements: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
            preferredQualifications: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
            hardSkills: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
            softSkills: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
            education: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
            experienceYears: components["schemas"]["JdAnalysisFieldEvidence.schema"];
            languageRequirements: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
            keywords: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
            warnings: components["schemas"]["Warning.schema"][];
        };
        /** API06SuccessResponse */
        "API06SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["JdAnalysisResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** MatchReportRequest */
        "MatchReportRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                resume: {
                    /** Format: uuid */
                    id: string;
                    content: components["schemas"]["ResumeContent.schema"];
                };
                jd: {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    company: string;
                    rawText: string;
                    responsibilities?: string[];
                    requirements?: string[];
                    preferredQualifications?: string[];
                    hardSkills?: string[];
                    softSkills?: string[];
                    education?: string[];
                    experienceYears?: components["schemas"]["ExperienceYearsRange.schema"] | null;
                    languageRequirements?: string[];
                    keywords?: string[];
                };
                strategy: {
                    targetLength?: number | null;
                    /** @enum {unknown} */
                    targetLanguage: "zh-CN" | "en-US" | "mixed" | "unknown";
                };
            };
        };
        /** MatchReport */
        "MatchReport.schema": {
            reportVersion: string;
            score: number;
            scoring: {
                weights: {
                    [key: string]: string | number | boolean | null;
                };
                explanation: string;
                /** @constant */
                noHiringProbability: true;
            };
            basicFit: {
                criterion: string;
                /** @enum {unknown} */
                status: "met" | "partial" | "not-met" | "unknown";
                evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            }[];
            keywordCoverage: {
                covered: string[];
                weak: string[];
                missing: string[];
            };
            capabilities: {
                capability: string;
                /** @enum {unknown} */
                status: "demonstrated" | "partial" | "missing" | "unknown";
                evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            }[];
            risks: string[];
            strategies: string[];
            questions: string[];
        };
        /** API07SuccessResponse */
        "API07SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["MatchReport.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** ResumeRewriteRequest */
        "ResumeRewriteRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                resume: {
                    /** Format: uuid */
                    id: string;
                    content: components["schemas"]["ResumeContent.schema"];
                };
                jd: {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    company: string;
                    rawText: string;
                    responsibilities?: string[];
                    requirements?: string[];
                    preferredQualifications?: string[];
                    hardSkills?: string[];
                    softSkills?: string[];
                    education?: string[];
                    experienceYears?: components["schemas"]["ExperienceYearsRange.schema"] | null;
                    languageRequirements?: string[];
                    keywords?: string[];
                };
                strategy: {
                    targetLength?: number | null;
                    emphasis?: string[];
                    immutableFieldPaths: string[];
                };
            };
        };
        /** ChangeProposal */
        "ChangeProposal.schema": {
            /** Format: uuid */
            proposalId: string;
            targetField: string;
            originalText: string;
            suggestedText?: string | null;
            question?: string | null;
            reason: string;
            jdRequirement: string;
            evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            /** @enum {unknown} */
            evidenceLevel: "E1" | "E2" | "E3";
            riskFlags: ("number-change" | "date-change" | "company-change" | "school-change" | "title-change" | "proper-noun-change" | "insufficient-evidence" | "unknown")[];
            normalizedOnly: boolean;
        } & (unknown & unknown);
        /** ResumeRewriteResult */
        "ResumeRewriteResult.schema": {
            proposals: components["schemas"]["ChangeProposal.schema"][];
            missingScopes: string[];
            rejectedE4Count: number;
            warnings: components["schemas"]["Warning.schema"][];
        };
        /** API08SuccessResponse */
        "API08SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["ResumeRewriteResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** QuestionGenerateRequest */
        "QuestionGenerateRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                jd: {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    company: string;
                    rawText: string;
                    responsibilities?: string[];
                    requirements?: string[];
                    preferredQualifications?: string[];
                    hardSkills?: string[];
                    softSkills?: string[];
                    education?: string[];
                    experienceYears?: components["schemas"]["ExperienceYearsRange.schema"] | null;
                    languageRequirements?: string[];
                    keywords?: string[];
                };
                resumeSummary: string | null;
                count: number;
                categories: ("behavioral" | "technical" | "project" | "business" | "company-role" | "hr" | "other" | "unknown")[];
                /** @enum {unknown} */
                difficulty: "easy" | "medium" | "hard" | "mixed" | "unknown";
            };
        };
        /** QuestionGenerateResult */
        "QuestionGenerateResult.schema": {
            candidates: {
                /** Format: uuid */
                candidateId: string;
                question: string;
                rationale: string;
                /** @enum {unknown} */
                category: "behavioral" | "technical" | "project" | "business" | "company-role" | "hr" | "other" | "unknown";
                /** @enum {unknown} */
                difficulty: "easy" | "medium" | "hard" | "unknown";
                evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            }[];
        };
        /** API09SuccessResponse */
        "API09SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["QuestionGenerateResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** SelfIntroGenerateRequest */
        "SelfIntroGenerateRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                resume: {
                    /** Format: uuid */
                    id: string;
                    content: components["schemas"]["ResumeContent.schema"];
                };
                jd: {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    company: string;
                    rawText: string;
                    responsibilities?: string[];
                    requirements?: string[];
                    preferredQualifications?: string[];
                    hardSkills?: string[];
                    softSkills?: string[];
                    education?: string[];
                    experienceYears?: components["schemas"]["ExperienceYearsRange.schema"] | null;
                    languageRequirements?: string[];
                    keywords?: string[];
                } | null;
                /** @enum {unknown} */
                targetDurationSec: 30 | 60 | 90 | 180;
                tone: string;
                focus: string[];
            };
        };
        /** SelfIntroGenerateResult */
        "SelfIntroGenerateResult.schema": {
            draft: string;
            estimatedDurationSec: number;
            evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            pendingConfirmations: string[];
        };
        /** API10SuccessResponse */
        "API10SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["SelfIntroGenerateResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** MockInterviewTurn */
        "MockInterviewTurn.schema": {
            /** Format: uuid */
            turnId: string;
            question: string;
            answer: string | null;
            feedback: string | null;
            /** Format: date-time */
            askedAt: string;
            answeredAt: string | null;
        };
        /** InterviewNextTurnRequest */
        "InterviewNextTurnRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                sessionSummary: string;
                interviewPlan: string[];
                recentTurns: components["schemas"]["MockInterviewTurn.schema"][];
                currentQuestion: string;
                currentAnswer: string;
                jd: {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    company: string;
                    rawText: string;
                    responsibilities?: string[];
                    requirements?: string[];
                    preferredQualifications?: string[];
                    hardSkills?: string[];
                    softSkills?: string[];
                    education?: string[];
                    experienceYears?: components["schemas"]["ExperienceYearsRange.schema"] | null;
                    languageRequirements?: string[];
                    keywords?: string[];
                };
                resumeFacts: string;
            };
        };
        /** InterviewNextTurnResult */
        "InterviewNextTurnResult.schema": {
            /** @constant */
            action: "clarification";
            question: string;
            feedback: string;
            evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            contextTruncated: boolean;
            warnings: components["schemas"]["Warning.schema"][];
        } | {
            /** @constant */
            action: "followUp";
            question: string;
            feedback: string;
            evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            contextTruncated: boolean;
            warnings: components["schemas"]["Warning.schema"][];
        } | {
            /** @constant */
            action: "nextQuestion";
            question: string;
            feedback: string;
            evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            contextTruncated: boolean;
            warnings: components["schemas"]["Warning.schema"][];
        } | {
            /** @constant */
            action: "finishSuggested";
            feedback: string;
            evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            contextTruncated: boolean;
            warnings: components["schemas"]["Warning.schema"][];
        };
        /** API11SuccessResponse */
        "API11SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["InterviewNextTurnResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** InterviewReportRequest */
        "InterviewReportRequest.schema": {
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                /** Format: uuid */
                sessionId: string;
                partial: boolean;
                jd: {
                    /** Format: uuid */
                    id: string;
                    title: string;
                    company: string;
                    rawText: string;
                    responsibilities?: string[];
                    requirements?: string[];
                    preferredQualifications?: string[];
                    hardSkills?: string[];
                    softSkills?: string[];
                    education?: string[];
                    experienceYears?: components["schemas"]["ExperienceYearsRange.schema"] | null;
                    languageRequirements?: string[];
                    keywords?: string[];
                };
                resumeFacts: string;
                turns: components["schemas"]["MockInterviewTurn.schema"][];
            };
        };
        /** InterviewReportResult */
        "InterviewReportResult.schema": {
            partial: boolean;
            insufficientInformation: boolean;
            overallScores: {
                /** @enum {unknown} */
                dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
                score: number | null;
                insufficientInformation: boolean;
                evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
                action: string;
            }[];
            perTurn: {
                /** Format: uuid */
                turnId: string;
                scores: {
                    /** @enum {unknown} */
                    dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
                    score: number | null;
                    insufficientInformation: boolean;
                    evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
                    action: string;
                }[];
                quotedAnswerExcerpt: string | null;
                actions: string[];
            }[];
            strengths: string[];
            risks: string[];
            actions: string[];
            recommendedQuestions: string[];
            /** @constant */
            hiringProbabilityIncluded: false;
        };
        /** API12SuccessResponse */
        "API12SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["InterviewReportResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** HealthStatus */
        "HealthStatus.schema": {
            /** @enum {unknown} */
            status: "ok" | "degraded";
            /** @constant */
            contractVersion: "2.0.0";
            /** Format: date-time */
            checkedAt: string;
        };
        /**
         * ResumeAssemblySource
         * @description Identity of the factual mother at capture. sourceResumeVersion is its integer CAS revision, not a contract version.
         */
        "ResumeAssemblySource.schema": {
            /** Format: uuid */
            resumeId: string;
            sourceResumeVersion: number;
            /** @enum {unknown} */
            sourceSchemaVersion: "2.0.0" | "2.1.0";
        };
        /**
         * ResumeAssemblyDirection
         * @description User-supplied expression context, never evidence of a fact or a JD requirement.
         */
        "ResumeAssemblyDirection.schema": {
            functionCategory: string;
            role: string;
            industry?: string;
        };
        /**
         * ResumeAssemblyItemBinding
         * @description RFC6901 paths relative to ResumeContent. sourcePath resolves in captured mother, snapshotPath in immutable selected original request snapshot, targetPath in the initial result content.
         */
        "ResumeAssemblyItemBinding.schema": {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "work";
                /** Format: uuid */
                itemId: string;
            };
            sourcePath: string;
            snapshotPath: string;
            targetPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "projects";
                /** Format: uuid */
                itemId: string;
            };
            sourcePath: string;
            snapshotPath: string;
            targetPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "education";
                /** Format: uuid */
                itemId: string;
            };
            sourcePath: string;
            snapshotPath: string;
            targetPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "skills";
                /** Format: uuid */
                itemId: string;
            };
            sourcePath: string;
            snapshotPath: string;
            targetPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "certifications";
                /** Format: uuid */
                itemId: string;
            };
            sourcePath: string;
            snapshotPath: string;
            targetPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "awards";
                /** Format: uuid */
                itemId: string;
            };
            sourcePath: string;
            snapshotPath: string;
            targetPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "languages";
                /** Format: uuid */
                itemId: string;
            };
            sourcePath: string;
            snapshotPath: string;
            targetPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "customSections";
                /** Format: uuid */
                sectionId: string;
                /** Format: uuid */
                itemId: string;
            };
            sourcePath: string;
            snapshotPath: string;
            targetPath: string;
        };
        /**
         * ResumeAssemblySelection
         * @description Drafts may clear selection. Generation and saved assets require at least one non-basics card. Preserve original order. Selection changes allocate a fresh snapshotId and increment inputRevision; mappings are fixed before dispatch.
         */
        "ResumeAssemblySelection.schema": {
            includeSummary: boolean;
            items: components["schemas"]["ResumeAssemblyItemBinding.schema"][];
        };
        /**
         * ResumeAssemblyFieldMapping
         * @description Only summary and existing bullet string leaves may be rewritten. Names, roles/titles, institutions, dates, details, keywords and numeric relationships are protected facts, never targets.
         */
        "ResumeAssemblyFieldMapping.schema": {
            locator: {
                /** @constant */
                kind: "summary";
            };
            /** @constant */
            sourceFieldPath: "/basics/summary";
            /** @constant */
            snapshotFieldPath: "/basics/summary";
            /** @constant */
            targetFieldPath: "/basics/summary";
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "work";
                /** Format: uuid */
                itemId: string;
            };
            sourceFieldPath: string;
            snapshotFieldPath: string;
            targetFieldPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "projects";
                /** Format: uuid */
                itemId: string;
            };
            sourceFieldPath: string;
            snapshotFieldPath: string;
            targetFieldPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "education";
                /** Format: uuid */
                itemId: string;
            };
            sourceFieldPath: string;
            snapshotFieldPath: string;
            targetFieldPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "skills";
                /** Format: uuid */
                itemId: string;
            };
            sourceFieldPath: string;
            snapshotFieldPath: string;
            targetFieldPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "certifications";
                /** Format: uuid */
                itemId: string;
            };
            sourceFieldPath: string;
            snapshotFieldPath: string;
            targetFieldPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "awards";
                /** Format: uuid */
                itemId: string;
            };
            sourceFieldPath: string;
            snapshotFieldPath: string;
            targetFieldPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "languages";
                /** Format: uuid */
                itemId: string;
            };
            sourceFieldPath: string;
            snapshotFieldPath: string;
            targetFieldPath: string;
        } | {
            locator: {
                /** @constant */
                kind: "item";
                /** @constant */
                category: "customSections";
                /** Format: uuid */
                sectionId: string;
                /** Format: uuid */
                itemId: string;
            };
            sourceFieldPath: string;
            snapshotFieldPath: string;
            targetFieldPath: string;
        };
        /**
         * ResumeAssemblyAllowedTarget
         * @description Unique targetId binds exactly one allowed mapping and its immutable snapshot originalText. Unknown, duplicate, overlapping or unselected targets fail before provider invocation.
         */
        "ResumeAssemblyAllowedTarget.schema": {
            /** Format: uuid */
            targetId: string;
            mapping: components["schemas"]["ResumeAssemblyFieldMapping.schema"];
            originalText: string;
        };
        /**
         * ResumeComposeRequest
         * @description JSON-only API-13. Suggestions may send necessary mother facts. Rewrite sends only selected original content and necessary facts; no full business library, JD, credentials or unselected cards. requestId is the existing X-Request-Id header.
         */
        "ResumeComposeRequest.schema": {
            /** @constant */
            mode: "selection-suggestions";
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                /** Format: uuid */
                assemblyTaskId: string;
                /** Format: uuid */
                resultId: string;
                inputRevision: number;
                source: components["schemas"]["ResumeAssemblySource.schema"];
                /** Format: uuid */
                snapshotId: string;
                snapshot: components["schemas"]["ResumeContent.schema"];
                direction: components["schemas"]["ResumeAssemblyDirection.schema"];
                availableItems: components["schemas"]["ResumeAssemblyItemBinding.schema"][];
            };
        } | {
            /** @constant */
            mode: "rewrite";
            provider: components["schemas"]["ProviderInvocation.schema"];
            /** @enum {unknown} */
            outputLanguage: "zh-CN" | "en-US";
            promptVersion?: string;
            input: {
                /** Format: uuid */
                assemblyTaskId: string;
                /** Format: uuid */
                resultId: string;
                inputRevision: number;
                source: components["schemas"]["ResumeAssemblySource.schema"];
                /** Format: uuid */
                snapshotId: string;
                snapshot: components["schemas"]["ResumeContent.schema"];
                direction: components["schemas"]["ResumeAssemblyDirection.schema"];
                selection: components["schemas"]["ResumeAssemblySelection.schema"] & {
                    items?: unknown[];
                };
                allowedTargets: components["schemas"]["ResumeAssemblyAllowedTarget.schema"][];
            };
        };
        /**
         * ResumeAssemblyItemLocator
         * @description Identity is scoped by category and custom sectionId plus itemId. Duplicate IDs in unrelated legacy scopes remain legal; ambiguous selected scopes fail domain validation.
         */
        "ResumeAssemblyItemLocator.schema": {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "work";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "projects";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "education";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "skills";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "certifications";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "awards";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "languages";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "customSections";
            /** Format: uuid */
            sectionId: string;
            /** Format: uuid */
            itemId: string;
        };
        /**
         * ResumeAssemblyEvidenceRef
         * @description API-13 only: entityId is the creation mother ID; fieldPath resolves against input.snapshot, never the live mother. itemId binds the containing scoped item; summary has null/no itemId. Quote/range must resolve and mapping traces to the captured mother.
         */
        "ResumeAssemblyEvidenceRef.schema": {
            /** @constant */
            entityType: "resume";
            /** Format: uuid */
            entityId: string;
            itemId?: string | null;
            fieldPath: string;
            quote?: string | null;
            range?: {
                start: number;
                end: number;
                /** @constant */
                unit: "unicodeCodePoint";
            } | null;
        } | {
            quote: unknown;
        } | {
            range: unknown;
        };
        /**
         * ResumeAssemblySuggestion
         * @description Optional recommendation for an available scoped card, never an automatic checkbox mutation.
         */
        "ResumeAssemblySuggestion.schema": {
            /** Format: uuid */
            suggestionId: string;
            locator: components["schemas"]["ResumeAssemblyItemLocator.schema"];
            reason: string;
            evidenceRefs: components["schemas"]["ResumeAssemblyEvidenceRef.schema"][];
        };
        /** ResumeAssemblyProposal */
        "ResumeAssemblyProposal.schema": {
            /** Format: uuid */
            proposalId: string;
            /** Format: uuid */
            targetId: string;
            mapping: components["schemas"]["ResumeAssemblyFieldMapping.schema"];
            originalText: string;
            suggestedText: string;
            reason: string;
            evidenceRefs: components["schemas"]["ResumeAssemblyEvidenceRef.schema"][];
            /** @enum {unknown} */
            evidenceLevel: "E1" | "E2";
        };
        /** ResumeAssemblyLocator */
        "ResumeAssemblyLocator.schema": {
            /** @constant */
            kind: "summary";
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "work";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "projects";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "education";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "skills";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "certifications";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "awards";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "languages";
            /** Format: uuid */
            itemId: string;
        } | {
            /** @constant */
            kind: "item";
            /** @constant */
            category: "customSections";
            /** Format: uuid */
            sectionId: string;
            /** Format: uuid */
            itemId: string;
        };
        /**
         * ResumeAssemblyQuestion
         * @description Missing fact question only; never a text proposal or saved resume statement.
         */
        "ResumeAssemblyQuestion.schema": {
            /** Format: uuid */
            questionId: string;
            /** @constant */
            evidenceLevel: "E3";
            question: string;
            locator?: components["schemas"]["ResumeAssemblyLocator.schema"];
        };
        /**
         * ResumeComposeResult
         * @description Complete validated JSON only. No partial success. E3 stays in questions and E4 only in rejected count. Omitted optional rewrites retain original text with explicit warnings; an incomplete core result fails.
         */
        "ResumeComposeResult.schema": {
            /** @constant */
            mode: "selection-suggestions";
            /** Format: uuid */
            assemblyTaskId: string;
            /** Format: uuid */
            resultId: string;
            inputRevision: number;
            /** Format: uuid */
            snapshotId: string;
            suggestions: components["schemas"]["ResumeAssemblySuggestion.schema"][];
            warnings: components["schemas"]["Warning.schema"][];
        } | {
            /** @constant */
            mode: "rewrite";
            /** Format: uuid */
            assemblyTaskId: string;
            /** Format: uuid */
            resultId: string;
            inputRevision: number;
            /** Format: uuid */
            snapshotId: string;
            proposals: components["schemas"]["ResumeAssemblyProposal.schema"][];
            missingQuestions: components["schemas"]["ResumeAssemblyQuestion.schema"][];
            rejectedE4Count: number;
            warnings: components["schemas"]["Warning.schema"][];
        };
        /** API13SuccessResponse */
        "API13SuccessResponse.schema": {
            /** Format: uuid */
            requestId: string;
            data: components["schemas"]["ResumeComposeResult.schema"];
            warnings: components["schemas"]["Warning.schema"][];
            provider: string;
            model: string;
            promptVersion: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** SalaryRange */
        "SalaryRange.schema": {
            minimum?: number | null;
            maximum?: number | null;
            currency: string;
            /** @enum {unknown} */
            period: "hour" | "day" | "month" | "year" | "unknown";
        };
        /** EntityMeta */
        "EntityMeta.schema": {
            /** Format: uuid */
            id: string;
            schemaVersion: string;
            revision: number;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            archivedAt: string | null;
        };
        /** SuccessEnvelope */
        "SuccessEnvelope.schema": {
            /** Format: uuid */
            requestId: string;
            data: unknown;
            warnings: components["schemas"]["Warning.schema"][];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        };
        /** StreamProgress */
        "StreamProgress.schema": {
            stage: string;
            completed: number;
            total?: number | null;
        };
        /** StreamEvent */
        "StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @enum {unknown} */
            capability: "API-01" | "API-02" | "API-03" | "API-04" | "API-05" | "API-06" | "API-07" | "API-08" | "API-09" | "API-10" | "API-11" | "API-12";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown);
        /** ResumePresentation */
        "ResumePresentation.schema": {
            templateId: string;
            /** @enum {unknown} */
            paper: "A4" | "Letter" | "unknown";
            appearance: {
                [key: string]: string | number | boolean | null;
            };
            sectionOrder: string[];
            hiddenSections: string[];
        };
        /** TemplateDescriptor */
        "TemplateDescriptor.schema": {
            id: string;
            version: string;
            name: string;
            supportedLanguages: ("zh-CN" | "en-US" | "mixed" | "unknown")[];
            scenarios: ("ats" | "engineering" | "consulting" | "campus-academic" | "creative-product" | "international-bilingual" | "unknown")[];
            supportedPaper: ("A4" | "Letter")[];
            rendererVersion: string;
            designRationale: string;
            /** @enum {unknown} */
            columns: 1 | 2;
            /** @enum {unknown} */
            density: "low" | "medium" | "high" | "unknown";
            /** @enum {unknown} */
            atsRisk: "low" | "medium" | "high" | "unknown";
        };
        /** LayoutIssue */
        "LayoutIssue.schema": {
            /** Format: uuid */
            issueId: string;
            /** @enum {unknown} */
            type: "orphan" | "split-item" | "missing-contact" | "long-link" | "low-contrast" | "overflow" | "unknown";
            /** @enum {unknown} */
            severity: "warning" | "blocking" | "unknown";
            fieldPath: string | null;
            message: string;
        };
        /** Resume */
        "Resume.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            name: string;
            /** @enum {unknown} */
            language: "zh-CN" | "en-US" | "mixed" | "unknown";
            targetRoles: string[];
            content: components["schemas"]["ResumeContent.schema"];
            presentation: components["schemas"]["ResumePresentation.schema"];
            completeness: number;
            warnings: components["schemas"]["Warning.schema"][];
            lastCheckedAt: string | null;
            /** @enum {unknown} */
            status: "active" | "archived" | "unknown";
        };
        /** ResumeVariant */
        "ResumeVariant.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            /** Format: uuid */
            parentResumeId: string;
            /** Format: uuid */
            targetJdId: string;
            name: string;
            content: components["schemas"]["ResumeContent.schema"];
            presentation: components["schemas"]["ResumePresentation.schema"];
            generationMeta: {
                /** Format: date-time */
                generatedAt: string;
                providerId: string;
                model: string;
                promptVersion: string;
                strategySummary: string;
                sourceResumeVersion: string;
            };
            acceptedChangeIds: string[];
            rejectedChangeIds: string[];
            versionLabel: string;
            exportHistory: {
                /** Format: date-time */
                exportedAt: string;
                /** @enum {unknown} */
                format: "pdf" | "text" | "unknown";
            }[];
        };
        /** JdFieldEvidence */
        "JdFieldEvidence.schema": {
            fieldPath: string;
            value?: unknown;
            confidence: number;
            /** @enum {unknown} */
            source: "extracted" | "inferred" | "user" | "unavailable" | "unknown";
            evidenceText?: string | null;
            evidenceRange?: {
                start: number;
                end: number;
                /** @constant */
                unit: "unicodeCodePoint";
            } | null;
            unavailable: boolean;
        };
        /** JD */
        "JD.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            title: string;
            company: string;
            location: string | null;
            sourceUrl: string | null;
            /** @enum {unknown} */
            sourceType: "paste" | "url" | "extension" | "manual" | "unknown";
            employmentType: string | null;
            seniority: string | null;
            department: string | null;
            salaryRange: components["schemas"]["SalaryRange.schema"] | null;
            rawText: string;
            responsibilities: string[];
            requirements: string[];
            preferredQualifications: string[];
            hardSkills: string[];
            softSkills: string[];
            education: string[];
            experienceYears: components["schemas"]["ExperienceYearsRange.schema"] | null;
            languageRequirements: string[];
            keywords: string[];
            evidence: components["schemas"]["JdFieldEvidence.schema"][];
            /** @enum {unknown} */
            parseStatus: "raw" | "analyzed" | "partial" | "failed" | "unknown";
            confidence: number;
            warnings: components["schemas"]["Warning.schema"][];
        };
        /** ApplicationEvent */
        "ApplicationEvent.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            /** Format: uuid */
            applicationId: string;
            /** @enum {unknown} */
            type: "created" | "status_changed" | "assessment" | "interview" | "follow_up" | "offer" | "note" | "custom" | "unknown";
            /** Format: date-time */
            occurredAt: string;
            title: string;
            note: string;
            fromStatus: string | null;
            toStatus: string | null;
            /** @enum {unknown} */
            source: "manual" | "derived" | "unknown";
        };
        /**
         * ResumeAssemblyCreationMeta
         * @description Facts creation has no fabricated provider/model. snapshotHash is SHA-256 of canonical UTF-8 sourceContentSnapshot (sorted object keys, preserved arrays, no whitespace). User clicks authorize the exact selection/direction; only validated E1/E2 expression may auto-save. Key is never part of metadata.
         */
        "ResumeAssemblyCreationMeta.schema": {
            /** @constant */
            method: "facts";
            /** Format: date-time */
            generatedAt: string;
            /** Format: date-time */
            authorizedAt: string;
            snapshotHash: string;
        } | {
            /** @constant */
            method: "direction-ai";
            /** Format: date-time */
            generatedAt: string;
            /** Format: date-time */
            authorizedAt: string;
            snapshotHash: string;
            /** Format: uuid */
            requestId: string;
            providerId: string;
            model: string;
            promptVersion: string;
        };
        /**
         * CustomResume
         * @description Independent full content/presentation asset. meta.id equals stable resultId; parentResumeId always resolves to Resume. sourceContentSnapshot contains selected original facts, including unchanged basics. Saved provenance is historical and never reapplied by array index after editing.
         */
        "CustomResume.schema": {
            meta: components["schemas"]["EntityMeta.schema"] & {
                /** @constant */
                schemaVersion?: "2.1.0";
            };
            name: string;
            /** @enum {unknown} */
            language: "zh-CN" | "en-US" | "mixed" | "unknown";
            /** Format: uuid */
            parentResumeId: string;
            sourceResumeVersion: number;
            selection: components["schemas"]["ResumeAssemblySelection.schema"] & {
                items?: unknown[];
            };
            sourceContentSnapshot: components["schemas"]["ResumeContent.schema"];
            content: components["schemas"]["ResumeContent.schema"];
            presentation: components["schemas"]["ResumePresentation.schema"];
            direction?: components["schemas"]["ResumeAssemblyDirection.schema"];
            creationMeta: components["schemas"]["ResumeAssemblyCreationMeta.schema"];
            /** Format: uuid */
            assemblyTaskId: string;
            /** Format: uuid */
            resultId: string;
            exportHistory: {
                /** Format: date-time */
                exportedAt: string;
                /** @enum {unknown} */
                format: "pdf" | "text" | "unknown";
            }[];
        } & unknown;
        /** Application */
        "Application.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            company: string;
            position: string;
            location: string | null;
            salary: components["schemas"]["SalaryRange.schema"] | null;
            source: string | null;
            url: string | null;
            jdId: string | null;
            resumeVariantId: string | null;
            linkedAssetSnapshots: {
                /** @enum {unknown} */
                assetType: "jd" | "resumeVariant" | "unknown";
                /** Format: uuid */
                assetId: string;
                deleted: boolean;
                title: string;
                company: string | null;
                /** Format: date-time */
                capturedAt: string;
            }[];
            /** @enum {unknown} */
            status: "saved" | "applied" | "assessment" | "interview" | "offer" | "rejected" | "withdrawn" | "unknown";
            appliedAt: string | null;
            nextStepAt: string | null;
            nextStepType: string | null;
            /** @enum {unknown} */
            priority: "low" | "medium" | "high" | "unknown";
            contactName: string | null;
            contactRole: string | null;
            contactInfo: string | null;
            notes: string;
            tags: string[];
            customFields: {
                [key: string]: string | number | boolean | null;
            };
            events: components["schemas"]["ApplicationEvent.schema"][];
            customResumeId?: string | null;
            /** @description Separate complete historical custom asset snapshot. No expansion of linkedAssetSnapshots.assetType. After deleting a live asset, preserve this snapshot and null its live ID. */
            customResumeSnapshot?: {
                /** Format: uuid */
                assetId: string;
                deleted: boolean;
                /** Format: date-time */
                capturedAt: string;
                resume: components["schemas"]["CustomResume.schema"];
            };
        } & unknown;
        /** Question */
        "Question.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            question: string;
            answerOutline: string;
            fullAnswer: string;
            /** @enum {unknown} */
            category: "behavioral" | "technical" | "project" | "business" | "company-role" | "hr" | "other" | "unknown";
            tags: string[];
            /** @enum {unknown} */
            difficulty: "easy" | "medium" | "hard" | "unknown";
            /** @enum {unknown} */
            mastery: "not-started" | "learning" | "mastered" | "unknown";
            lastReviewedAt: string | null;
            /** @enum {unknown} */
            source: "manual" | "ai" | "mock_interview" | "unknown";
            jdId: string | null;
            mockInterviewSessionId: string | null;
        };
        /** SelfIntroDraft */
        "SelfIntroDraft.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            /** Format: uuid */
            resumeId: string;
            jdId: string | null;
            /** @enum {unknown} */
            language: "zh-CN" | "en-US" | "mixed" | "unknown";
            /** @enum {unknown} */
            targetDurationSec: 30 | 60 | 90 | 180;
            tone: string;
            focus: string[];
            content: string;
            evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
        };
        /** MockInterviewSession */
        "MockInterviewSession.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            /** Format: uuid */
            jdId: string;
            /** Format: uuid */
            resumeId: string;
            applicationId: string | null;
            interviewType: string;
            /** @enum {unknown} */
            difficulty: "easy" | "medium" | "hard" | "unknown";
            plannedQuestionCount: number;
            /** @enum {unknown} */
            status: "draft" | "active" | "completed" | "abandoned" | "unknown";
            turns: components["schemas"]["MockInterviewTurn.schema"][];
            report: components["schemas"]["InterviewReportResult.schema"] | null;
            providerId: string | null;
            model: string | null;
            promptVersion: string | null;
        };
        /** Activity */
        "Activity.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            type: string;
            message: string;
            entityType: string | null;
            entityId: string | null;
        };
        /** ViewConfig */
        "ViewConfig.schema": {
            meta: components["schemas"]["EntityMeta.schema"];
            /** @enum {unknown} */
            scope: "applications" | "resumes" | "jds" | "questions" | "interview" | "unknown";
            /** @enum {unknown} */
            viewType: "table" | "board" | "calendar" | "statistics" | "unknown";
            name: string;
            filters: {
                [key: string]: string | number | boolean | null;
            };
            grouping: string | null;
            columns: {
                id: string;
                visible: boolean;
                width: number | null;
                /** @enum {unknown} */
                frozen: "none" | "left" | "right";
            }[];
            /** @enum {unknown} */
            density: "compact" | "comfortable" | "spacious";
            boardCardFields: string[];
            calendarRange: {
                /** Format: date */
                startDate: string;
                /** Format: date */
                endDate: string;
            } | null;
            sort: {
                field: string;
                /** @enum {unknown} */
                direction: "asc" | "desc";
            }[];
        };
        /** BackupPackage */
        "BackupPackage.schema": {
            schemaVersion: string;
            appVersion: string;
            /** Format: date-time */
            exportedAt: string;
            source: string;
            entities: {
                resumes: components["schemas"]["Resume.schema"][];
                resumeVariants: components["schemas"]["ResumeVariant.schema"][];
                jds: components["schemas"]["JD.schema"][];
                applications: components["schemas"]["Application.schema"][];
                applicationEvents: components["schemas"]["ApplicationEvent.schema"][];
                questions: components["schemas"]["Question.schema"][];
                selfIntroDrafts: components["schemas"]["SelfIntroDraft.schema"][];
                mockInterviewSessions: components["schemas"]["MockInterviewSession.schema"][];
                activities: components["schemas"]["Activity.schema"][];
                viewConfigs: components["schemas"]["ViewConfig.schema"][];
                customResumes?: components["schemas"]["CustomResume.schema"][];
            };
            counts: {
                [key: string]: string | number | boolean | null;
            };
            dependencyCheck: {
                valid: boolean;
                issues: string[];
            };
            checksum: string;
            exclusions: ("apiKeys" | "originalFiles" | "caches" | "temporaryAiResponses" | "runtimeLogs")[];
        };
        /** AIProviderConfigPublic */
        "AIProviderConfigPublic.schema": {
            /** Format: uuid */
            id: string;
            /** @enum {unknown} */
            providerId: "kimi" | "deepseek" | "qwen" | "glm" | "custom" | "unknown";
            displayName: string;
            /** Format: uri */
            baseUrl?: string;
            model: string;
            capabilities: ("json" | "streaming" | "long-context" | "unknown")[];
            isDefault: boolean;
            lastTestedAt?: string | null;
        };
        /** WizardDraft */
        "WizardDraft.schema": {
            /** Format: uuid */
            taskId: string;
            masterResumeName: string;
            /** @enum {unknown} */
            language: "zh-CN" | "en-US" | "mixed" | "unknown";
            templateId: string;
            /** @enum {unknown} */
            paper: "A4" | "Letter";
            currentStep: number;
            content: components["schemas"]["ResumeContent.schema"];
            /** Format: date-time */
            expiresAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        /** ImportTask */
        "ImportTask.schema": {
            /** Format: uuid */
            taskId: string;
            /** @enum {unknown} */
            stage: "selected" | "uploading" | "extracting" | "structuring" | "reviewing" | "committing" | "completed" | "failed" | "cancelled" | "unknown";
            progress: number;
            parseResult: components["schemas"]["FileParseResult.schema"] | null;
            structureResult: components["schemas"]["ResumeStructureResult.schema"] | null;
            reviewDraft: components["schemas"]["ResumeContent.schema"] | null;
            unclassifiedFragmentDecisions: {
                /** Format: uuid */
                fragmentId: string;
                /** @enum {unknown} */
                disposition: "pending" | "included" | "excluded" | "mapped";
                targetField: string | null;
            }[];
            error: components["schemas"]["ErrorObject.schema"] | null;
            /** Format: date-time */
            expiresAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        /**
         * API07PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API07PartialData.schema": {
            capabilities: {
                capability: string;
                /** @enum {unknown} */
                status: "demonstrated" | "partial" | "missing" | "unknown";
                evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            }[];
        };
        /**
         * API08PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API08PartialData.schema": {
            proposals: components["schemas"]["ChangeProposal.schema"][];
        };
        /** MatchTask */
        "MatchTask.schema": {
            /** Format: uuid */
            taskId: string;
            /** Format: uuid */
            resumeId: string;
            /** Format: uuid */
            jdId: string;
            inputRevisions: {
                resumeRevision: number;
                jdRevision: number;
            };
            /** @enum {unknown} */
            stage: "report" | "rewrite" | "review" | "completed" | "failed" | "cancelled" | "unknown";
            report: components["schemas"]["MatchReport.schema"] | null;
            reportPartial: components["schemas"]["API07PartialData.schema"] | null;
            proposals: components["schemas"]["ChangeProposal.schema"][];
            rewritePartial: components["schemas"]["API08PartialData.schema"] | null;
            decisions: {
                /** Format: uuid */
                proposalId: string;
                /** @enum {unknown} */
                decision: "pending" | "accepted" | "accepted-edited" | "rejected" | "restored";
                editedText: string | null;
                decidedAt: string | null;
            }[];
            reviewedChangeIds: string[];
            /** Format: date-time */
            expiresAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        /** AiTaskState */
        "AiTaskState.schema": {
            /** Format: uuid */
            taskId: string;
            /** Format: uuid */
            requestId: string;
            retryOfRequestId: string | null;
            /** @enum {unknown} */
            capability: "API-01" | "API-02" | "API-03" | "API-04" | "API-05" | "API-06" | "API-07" | "API-08" | "API-09" | "API-10" | "API-11" | "API-12";
            /** @enum {unknown} */
            status: "draft" | "queued" | "running" | "partial" | "validating" | "reviewable" | "committed" | "cancelled" | "failed" | "expired";
            expiresAt: string | null;
            /** Format: date-time */
            updatedAt: string;
            lastSequence: number;
            warnings: components["schemas"]["Warning.schema"][];
            error: components["schemas"]["ErrorObject.schema"] | null;
        };
        /** CapturePayload */
        "CapturePayload.schema": {
            /** Format: uuid */
            captureId: string;
            /** Format: date-time */
            capturedAt: string;
            /** Format: uri */
            sourceUrl: string;
            /** @enum {unknown} */
            sourceType: "site-adapter" | "reader-mode" | "selected-text" | "manual" | "unknown";
            adapterId: string | null;
            title: string;
            company: string;
            location: string | null;
            rawText: string;
            /** @constant */
            userConfirmed: true;
        };
        /** ExtensionHandoff */
        "ExtensionHandoff.schema": {
            nonce: string;
            targetOrigin: string;
            /** Format: uuid */
            handoffId: string;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            expiresAt: string;
            payload: components["schemas"]["CapturePayload.schema"];
            consumedAt: string | null;
        };
        /** ConflictRecord */
        "ConflictRecord.schema": {
            /** Format: uuid */
            conflictId: string;
            entityType: string;
            /** Format: uuid */
            entityId: string;
            /** Format: date-time */
            localUpdatedAt: string;
            /** Format: date-time */
            incomingUpdatedAt: string;
            fields: string[];
            /** @enum {unknown} */
            resolution: "pending" | "keep-local" | "use-incoming" | "merge" | "unknown";
        };
        /**
         * FileParseRequest
         * @description Fixture representation of the multipart request. Real HTTP uses a binary file part; syntheticContent avoids committing very large or malicious binaries.
         */
        "FileParseRequest.schema": {
            fileName: string;
            /** @enum {unknown} */
            mediaType: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            sizeBytes: number;
            contentBase64?: string;
            syntheticContent?: {
                /** @enum {unknown} */
                kind: "size-boundary" | "encrypted" | "corrupt" | "scanned" | "mime-spoof" | "zip-bomb" | "unknown";
                sha256: string;
            };
            options?: components["schemas"]["FileParseOptions.schema"];
        } & ({
            contentBase64: unknown;
        } | {
            syntheticContent: unknown;
        });
        /**
         * API02PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API02PartialData.schema": {
            candidates: {
                /** Format: uuid */
                candidateId: string;
                text: string;
                evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
                /** @enum {unknown} */
                evidenceLevel: "E1" | "E2" | "E3" | "unknown";
                rationale: string;
                warnings: components["schemas"]["Warning.schema"][];
            }[];
        };
        /** API02StreamProgress */
        "API02StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "prepare" | "draft" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API02StreamEvent */
        "API02StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-02";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API02StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /**
         * API04PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API04PartialData.schema": {
            fieldEvidence: components["schemas"]["EvidenceRef.schema"][];
        };
        /** API04StreamProgress */
        "API04StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "map" | "evidence" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API04StreamEvent */
        "API04StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-04";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API04StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /**
         * API06PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API06PartialData.schema": {
            fields: components["schemas"]["JdAnalysisFieldEvidence.schema"][];
        };
        /** API06StreamProgress */
        "API06StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "extract" | "infer" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API06StreamEvent */
        "API06StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-06";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API06StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /** API07StreamProgress */
        "API07StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "analyze" | "evidence" | "score" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API07StreamEvent */
        "API07StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-07";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API07StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /** API08StreamProgress */
        "API08StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "analyze" | "evidence" | "draft" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API08StreamEvent */
        "API08StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-08";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API08StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /**
         * API09PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API09PartialData.schema": {
            candidates: {
                /** Format: uuid */
                candidateId: string;
                question: string;
                rationale: string;
                /** @enum {unknown} */
                category: "behavioral" | "technical" | "project" | "business" | "company-role" | "hr" | "other" | "unknown";
                /** @enum {unknown} */
                difficulty: "easy" | "medium" | "hard" | "unknown";
                evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
            }[];
        };
        /** API09StreamProgress */
        "API09StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "plan" | "generate" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API09StreamEvent */
        "API09StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-09";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API09StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /**
         * API10PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API10PartialData.schema": {
            draft: string;
            evidenceRefs: components["schemas"]["EvidenceRef.schema"][];
        };
        /** API10StreamProgress */
        "API10StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "select-evidence" | "draft" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API10StreamEvent */
        "API10StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-10";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API10StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /**
         * API11PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API11PartialData.schema": {
            feedback: string;
        };
        /** API11StreamProgress */
        "API11StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "context" | "evaluate" | "generate" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API11StreamEvent */
        "API11StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-11";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API11StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /**
         * API12PartialData
         * @description Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
         */
        "API12PartialData.schema": {
            perTurn: {
                /** Format: uuid */
                turnId: string;
                summary: string;
            }[];
        };
        /** API12StreamProgress */
        "API12StreamProgress.schema": {
            /** @enum {unknown} */
            stage: "aggregate" | "score" | "evidence" | "validate";
            completed: number;
            total?: number | null;
        };
        /** API12StreamEvent */
        "API12StreamEvent.schema": {
            /** Format: uuid */
            eventId: string;
            /** Format: uuid */
            requestId: string;
            sequence: number;
            /** @enum {unknown} */
            type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
            /** @constant */
            capability: "API-12";
            /** Format: date-time */
            timestamp: string;
            progress?: components["schemas"]["API12StreamProgress.schema"];
            data?: unknown;
            warning?: components["schemas"]["Warning.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            provider?: string;
            model?: string;
            promptVersion?: string;
            usage?: components["schemas"]["Usage.schema"];
        } & (unknown & unknown & unknown & unknown & unknown);
        /** ResumeAssemblyRequestIdentity */
        "ResumeAssemblyRequestIdentity.schema": {
            /** Format: uuid */
            requestId: string;
            retryOfRequestId: string | null;
            inputRevision: number;
            /** Format: uuid */
            snapshotId: string;
            /** Format: date-time */
            startedAt: string;
            /** @enum {unknown} */
            status: "active" | "completed" | "cancelled" | "invalidated";
            requestSnapshot: components["schemas"]["ResumeComposeRequest.schema"] & {
                /** @constant */
                mode?: "rewrite";
            };
        };
        /** ResumeAssemblyCommit */
        "ResumeAssemblyCommit.schema": {
            /** Format: uuid */
            commitId: string;
            /** Format: uuid */
            resultId: string;
            inputRevision: number;
            /** Format: date-time */
            committedAt: string;
        };
        /**
         * ResumeAssemblyTask
         * @description Generated taskStates.kind=assemblyTask payload. The first draft fixes taskId/resultId and can persist blank name, no mother and empty selection. Active stages require complete inputs. Failed/cancelled preserve even incomplete forms; no private draft DTO or second store. Commit is CAS atomic with entity/index and source check. Key/raw responses/tasks excluded from backup.
         */
        "ResumeAssemblyTask.schema": {
            /** Format: uuid */
            taskId: string;
            /** Format: uuid */
            resultId: string;
            /** @constant */
            stage: "draft";
            inputRevision: number;
            source?: components["schemas"]["ResumeAssemblySource.schema"];
            sourceContentSnapshot?: components["schemas"]["ResumeContent.schema"];
            sourcePresentationSnapshot?: components["schemas"]["ResumePresentation.schema"];
            /** Format: uuid */
            snapshotId: string;
            selectedContentSnapshot?: components["schemas"]["ResumeContent.schema"];
            selection?: components["schemas"]["ResumeAssemblySelection.schema"];
            name?: string;
            /** @enum {unknown} */
            language?: "zh-CN" | "en-US" | "mixed" | "unknown";
            presentation?: components["schemas"]["ResumePresentation.schema"];
            direction?: components["schemas"]["ResumeAssemblyDirection.schema"];
            /** @enum {unknown} */
            method?: "facts" | "direction-ai";
            /** @enum {unknown} */
            sourceRevisionDecision?: "unchanged" | "use-captured" | "reload-required";
            request?: components["schemas"]["ResumeAssemblyRequestIdentity.schema"];
            validatedResult?: components["schemas"]["CustomResume.schema"];
            commit?: components["schemas"]["ResumeAssemblyCommit.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            /** Format: date-time */
            cancelledAt?: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: date-time */
            expiresAt: string;
        } | ({
            /** Format: uuid */
            taskId: string;
            /** Format: uuid */
            resultId: string;
            /** @enum {unknown} */
            stage: "generating" | "validating" | "saving" | "completed";
            inputRevision: number;
            source: components["schemas"]["ResumeAssemblySource.schema"];
            sourceContentSnapshot: components["schemas"]["ResumeContent.schema"];
            sourcePresentationSnapshot: components["schemas"]["ResumePresentation.schema"];
            /** Format: uuid */
            snapshotId: string;
            selectedContentSnapshot: components["schemas"]["ResumeContent.schema"];
            selection: components["schemas"]["ResumeAssemblySelection.schema"] & {
                items?: unknown[];
            };
            name: string;
            /** @enum {unknown} */
            language: "zh-CN" | "en-US" | "mixed" | "unknown";
            presentation: components["schemas"]["ResumePresentation.schema"];
            direction?: components["schemas"]["ResumeAssemblyDirection.schema"];
            /** @enum {unknown} */
            method: "facts" | "direction-ai";
            /** @enum {unknown} */
            sourceRevisionDecision: "unchanged" | "use-captured" | "reload-required";
            request?: components["schemas"]["ResumeAssemblyRequestIdentity.schema"];
            validatedResult?: components["schemas"]["CustomResume.schema"];
            commit?: components["schemas"]["ResumeAssemblyCommit.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            /** Format: date-time */
            cancelledAt?: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: date-time */
            expiresAt: string;
        } & (unknown & unknown & unknown & unknown & unknown & unknown)) | {
            /** Format: uuid */
            taskId: string;
            /** Format: uuid */
            resultId: string;
            /** @constant */
            stage: "failed";
            inputRevision: number;
            source?: components["schemas"]["ResumeAssemblySource.schema"];
            sourceContentSnapshot?: components["schemas"]["ResumeContent.schema"];
            sourcePresentationSnapshot?: components["schemas"]["ResumePresentation.schema"];
            /** Format: uuid */
            snapshotId: string;
            selectedContentSnapshot?: components["schemas"]["ResumeContent.schema"];
            selection?: components["schemas"]["ResumeAssemblySelection.schema"];
            name?: string;
            /** @enum {unknown} */
            language?: "zh-CN" | "en-US" | "mixed" | "unknown";
            presentation?: components["schemas"]["ResumePresentation.schema"];
            direction?: components["schemas"]["ResumeAssemblyDirection.schema"];
            /** @enum {unknown} */
            method?: "facts" | "direction-ai";
            /** @enum {unknown} */
            sourceRevisionDecision?: "unchanged" | "use-captured" | "reload-required";
            request?: components["schemas"]["ResumeAssemblyRequestIdentity.schema"];
            validatedResult?: components["schemas"]["CustomResume.schema"];
            commit?: components["schemas"]["ResumeAssemblyCommit.schema"];
            error: components["schemas"]["ErrorObject.schema"];
            /** Format: date-time */
            cancelledAt?: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: date-time */
            expiresAt: string;
        } | {
            /** Format: uuid */
            taskId: string;
            /** Format: uuid */
            resultId: string;
            /** @constant */
            stage: "cancelled";
            inputRevision: number;
            source?: components["schemas"]["ResumeAssemblySource.schema"];
            sourceContentSnapshot?: components["schemas"]["ResumeContent.schema"];
            sourcePresentationSnapshot?: components["schemas"]["ResumePresentation.schema"];
            /** Format: uuid */
            snapshotId: string;
            selectedContentSnapshot?: components["schemas"]["ResumeContent.schema"];
            selection?: components["schemas"]["ResumeAssemblySelection.schema"];
            name?: string;
            /** @enum {unknown} */
            language?: "zh-CN" | "en-US" | "mixed" | "unknown";
            presentation?: components["schemas"]["ResumePresentation.schema"];
            direction?: components["schemas"]["ResumeAssemblyDirection.schema"];
            /** @enum {unknown} */
            method?: "facts" | "direction-ai";
            /** @enum {unknown} */
            sourceRevisionDecision?: "unchanged" | "use-captured" | "reload-required";
            request?: components["schemas"]["ResumeAssemblyRequestIdentity.schema"];
            validatedResult?: components["schemas"]["CustomResume.schema"];
            commit?: components["schemas"]["ResumeAssemblyCommit.schema"];
            error?: components["schemas"]["ErrorObject.schema"];
            /** Format: date-time */
            cancelledAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: date-time */
            expiresAt: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    api01: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "promptVersion": "2.0.0-prompt.1",
                 *       "probe": {
                 *         "requireJson": true,
                 *         "requireStreaming": true
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["ConnectionTestRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "providerId": "kimi",
                     *         "model": "synthetic-model",
                     *         "latencyMs": 120,
                     *         "capabilities": [
                     *           "json",
                     *           "streaming"
                     *         ],
                     *         "diagnosticWarnings": []
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API01SuccessResponse.schema"];
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api02: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "promptVersion": "2.0.0-prompt.1",
                 *       "input": {
                 *         "fieldPath": "/work/0/bullets/0",
                 *         "currentValue": "将批处理耗时从 30 分钟降至 12 分钟",
                 *         "factualContext": [
                 *           {
                 *             "entityId": "22222222-2222-4222-8222-222222222222",
                 *             "itemId": "33333333-3333-4333-8333-333333333333",
                 *             "fieldPath": "/work/0/bullets/0",
                 *             "text": "将批处理耗时从 30 分钟降至 12 分钟"
                 *           }
                 *         ],
                 *         "instruction": "在不改变事实的前提下精炼"
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["ResumeFieldAssistRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "candidates": [
                     *           {
                     *             "candidateId": "66666666-6666-4666-8666-666666666666",
                     *             "text": "优化批处理流程，将耗时从 30 分钟降至 12 分钟。",
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ],
                     *             "evidenceLevel": "E2",
                     *             "rationale": "保持事实并提升表达",
                     *             "warnings": []
                     *           }
                     *         ],
                     *         "missingQuestions": []
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API02SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api03: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                    options?: components["schemas"]["FileParseOptions.schema"];
                };
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "mediaType": "application/pdf",
                     *         "sizeBytes": 596,
                     *         "pageCount": 1,
                     *         "blocks": [
                     *           {
                     *             "blockId": "33333333-3333-4333-8333-333333333333",
                     *             "blockIndex": 0,
                     *             "pageNumber": 1,
                     *             "text": "林示例 后端工程师 TypeScript",
                     *             "bbox": null,
                     *             "styleHints": [],
                     *             "confidence": 0.98,
                     *             "warnings": []
                     *           }
                     *         ],
                     *         "warnings": []
                     *       },
                     *       "warnings": []
                     *     }
                     */
                    "application/json": components["schemas"]["API03SuccessResponse.schema"];
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api04: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "input": {
                 *         "blocks": [
                 *           {
                 *             "blockId": "33333333-3333-4333-8333-333333333333",
                 *             "blockIndex": 0,
                 *             "pageNumber": 1,
                 *             "text": "林示例 后端工程师 TypeScript",
                 *             "bbox": null,
                 *             "styleHints": [],
                 *             "confidence": 0.98,
                 *             "warnings": []
                 *           }
                 *         ],
                 *         "userHints": ""
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["ResumeStructureRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "draft": {
                     *           "basics": {
                     *             "fullName": "林示例",
                     *             "headline": "后端工程师",
                     *             "email": "synthetic@example.invalid",
                     *             "phone": null,
                     *             "location": "上海",
                     *             "summary": "专注于可靠的服务端工程。",
                     *             "links": []
                     *           },
                     *           "targetRoles": [
                     *             "后端工程师"
                     *           ],
                     *           "work": [
                     *             {
                     *               "itemId": "33333333-3333-4333-8333-333333333333",
                     *               "title": "示例科技有限公司",
                     *               "subtitle": "后端工程师",
                     *               "startDate": {
                     *                 "year": 2023,
                     *                 "month": 1
                     *               },
                     *               "endDate": null,
                     *               "current": true,
                     *               "bullets": [
                     *                 "将批处理耗时从 30 分钟降至 12 分钟"
                     *               ],
                     *               "keywords": [
                     *                 "TypeScript",
                     *                 "Node.js"
                     *               ],
                     *               "details": {}
                     *             }
                     *           ],
                     *           "projects": [],
                     *           "education": [
                     *             {
                     *               "itemId": "33333333-3333-4333-8333-333333333333",
                     *               "title": "示例科技有限公司",
                     *               "subtitle": "后端工程师",
                     *               "startDate": {
                     *                 "year": 2023,
                     *                 "month": 1
                     *               },
                     *               "endDate": null,
                     *               "current": true,
                     *               "bullets": [
                     *                 "将批处理耗时从 30 分钟降至 12 分钟"
                     *               ],
                     *               "keywords": [
                     *                 "TypeScript",
                     *                 "Node.js"
                     *               ],
                     *               "details": {}
                     *             }
                     *           ],
                     *           "skills": [
                     *             {
                     *               "itemId": "33333333-3333-4333-8333-333333333333",
                     *               "title": "工程技能",
                     *               "subtitle": "",
                     *               "startDate": null,
                     *               "endDate": null,
                     *               "current": false,
                     *               "bullets": [
                     *                 "TypeScript",
                     *                 "Node.js"
                     *               ],
                     *               "keywords": [
                     *                 "TypeScript",
                     *                 "Node.js"
                     *               ],
                     *               "details": {}
                     *             }
                     *           ],
                     *           "certifications": [],
                     *           "awards": [],
                     *           "languages": [],
                     *           "customSections": []
                     *         },
                     *         "fieldEvidence": [
                     *           {
                     *             "entityType": "resume",
                     *             "entityId": "22222222-2222-4222-8222-222222222222",
                     *             "itemId": "33333333-3333-4333-8333-333333333333",
                     *             "fieldPath": "/work/0/bullets/0",
                     *             "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *             "range": null
                     *           }
                     *         ],
                     *         "confidence": 0.94,
                     *         "warnings": [],
                     *         "unclassifiedFragments": []
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API04SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api05: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "url": "https://jobs.example.invalid/position/1"
                 *     }
                 */
                "application/json": components["schemas"]["JdFetchRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "requestedUrl": "https://jobs.example.invalid/position/1",
                     *         "finalUrl": "https://jobs.example.invalid/position/1",
                     *         "canonicalUrl": null,
                     *         "titleCandidates": [
                     *           "后端工程师"
                     *         ],
                     *         "text": "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
                     *         "contentType": "text/html",
                     *         "fetchedAt": "2026-08-14T08:00:00Z",
                     *         "redirectCount": 0,
                     *         "warnings": []
                     *       },
                     *       "warnings": []
                     *     }
                     */
                    "application/json": components["schemas"]["API05SuccessResponse.schema"];
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api06: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "input": {
                 *         "jd": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "title": "后端工程师",
                 *           "company": "合成招聘公司",
                 *           "rawText": "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
                 *           "responsibilities": [
                 *             "开发可靠服务"
                 *           ],
                 *           "requirements": [
                 *             "熟悉 TypeScript"
                 *           ],
                 *           "preferredQualifications": [],
                 *           "hardSkills": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ],
                 *           "softSkills": [
                 *             "沟通协作"
                 *           ],
                 *           "education": [
                 *             "本科及以上学历"
                 *           ],
                 *           "experienceYears": {
                 *             "minimumYears": 3,
                 *             "maximumYears": null,
                 *             "rawText": "3 年以上"
                 *           },
                 *           "languageRequirements": [
                 *             "英语可读写"
                 *           ],
                 *           "keywords": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ]
                 *         },
                 *         "confirmedFields": {}
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["JdAnalyzeRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "title": {
                     *           "fieldPath": "/title",
                     *           "value": "后端工程师",
                     *           "confidence": 0.95,
                     *           "source": "extracted",
                     *           "evidenceText": "后端工程师",
                     *           "evidenceRange": {
                     *             "start": 0,
                     *             "end": 5,
                     *             "unit": "unicodeCodePoint"
                     *           },
                     *           "unavailable": false
                     *         },
                     *         "company": {
                     *           "fieldPath": "/company",
                     *           "value": "合成招聘公司",
                     *           "confidence": 0.95,
                     *           "source": "extracted",
                     *           "evidenceText": "合成招聘公司",
                     *           "evidenceRange": {
                     *             "start": 0,
                     *             "end": 6,
                     *             "unit": "unicodeCodePoint"
                     *           },
                     *           "unavailable": false
                     *         },
                     *         "responsibilities": [
                     *           {
                     *             "fieldPath": "/responsibilities/0",
                     *             "value": "开发可靠服务",
                     *             "confidence": 0.95,
                     *             "source": "extracted",
                     *             "evidenceText": "开发可靠服务",
                     *             "evidenceRange": {
                     *               "start": 0,
                     *               "end": 6,
                     *               "unit": "unicodeCodePoint"
                     *             },
                     *             "unavailable": false
                     *           }
                     *         ],
                     *         "requirements": [
                     *           {
                     *             "fieldPath": "/requirements/0",
                     *             "value": "熟悉 TypeScript",
                     *             "confidence": 0.95,
                     *             "source": "extracted",
                     *             "evidenceText": "熟悉 TypeScript",
                     *             "evidenceRange": {
                     *               "start": 0,
                     *               "end": 13,
                     *               "unit": "unicodeCodePoint"
                     *             },
                     *             "unavailable": false
                     *           }
                     *         ],
                     *         "preferredQualifications": [],
                     *         "hardSkills": [
                     *           {
                     *             "fieldPath": "/hardSkills/0",
                     *             "value": "TypeScript",
                     *             "confidence": 0.95,
                     *             "source": "extracted",
                     *             "evidenceText": "TypeScript",
                     *             "evidenceRange": {
                     *               "start": 0,
                     *               "end": 10,
                     *               "unit": "unicodeCodePoint"
                     *             },
                     *             "unavailable": false
                     *           }
                     *         ],
                     *         "softSkills": [
                     *           {
                     *             "fieldPath": "/softSkills/0",
                     *             "value": "沟通协作",
                     *             "confidence": 0.95,
                     *             "source": "extracted",
                     *             "evidenceText": "沟通协作",
                     *             "evidenceRange": {
                     *               "start": 0,
                     *               "end": 4,
                     *               "unit": "unicodeCodePoint"
                     *             },
                     *             "unavailable": false
                     *           }
                     *         ],
                     *         "education": [
                     *           {
                     *             "fieldPath": "/education/0",
                     *             "value": "本科及以上学历",
                     *             "confidence": 0.95,
                     *             "source": "extracted",
                     *             "evidenceText": "本科及以上学历",
                     *             "evidenceRange": {
                     *               "start": 0,
                     *               "end": 7,
                     *               "unit": "unicodeCodePoint"
                     *             },
                     *             "unavailable": false
                     *           }
                     *         ],
                     *         "experienceYears": {
                     *           "fieldPath": "/experienceYears",
                     *           "value": {
                     *             "minimumYears": 3,
                     *             "maximumYears": null,
                     *             "rawText": "3 年以上"
                     *           },
                     *           "confidence": 0.95,
                     *           "source": "extracted",
                     *           "evidenceText": "[object Object]",
                     *           "evidenceRange": {
                     *             "start": 0,
                     *             "end": 15,
                     *             "unit": "unicodeCodePoint"
                     *           },
                     *           "unavailable": false
                     *         },
                     *         "languageRequirements": [
                     *           {
                     *             "fieldPath": "/languageRequirements/0",
                     *             "value": "英语可读写",
                     *             "confidence": 0.95,
                     *             "source": "extracted",
                     *             "evidenceText": "英语可读写",
                     *             "evidenceRange": {
                     *               "start": 0,
                     *               "end": 5,
                     *               "unit": "unicodeCodePoint"
                     *             },
                     *             "unavailable": false
                     *           }
                     *         ],
                     *         "keywords": [
                     *           {
                     *             "fieldPath": "/keywords/0",
                     *             "value": "TypeScript",
                     *             "confidence": 0.95,
                     *             "source": "extracted",
                     *             "evidenceText": "TypeScript",
                     *             "evidenceRange": {
                     *               "start": 0,
                     *               "end": 10,
                     *               "unit": "unicodeCodePoint"
                     *             },
                     *             "unavailable": false
                     *           }
                     *         ],
                     *         "warnings": []
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API06SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api07: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "input": {
                 *         "resume": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "content": {
                 *             "basics": {
                 *               "fullName": "林示例",
                 *               "headline": "后端工程师",
                 *               "email": "synthetic@example.invalid",
                 *               "phone": null,
                 *               "location": "上海",
                 *               "summary": "专注于可靠的服务端工程。",
                 *               "links": []
                 *             },
                 *             "targetRoles": [
                 *               "后端工程师"
                 *             ],
                 *             "work": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "示例科技有限公司",
                 *                 "subtitle": "后端工程师",
                 *                 "startDate": {
                 *                   "year": 2023,
                 *                   "month": 1
                 *                 },
                 *                 "endDate": null,
                 *                 "current": true,
                 *                 "bullets": [
                 *                   "将批处理耗时从 30 分钟降至 12 分钟"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "projects": [],
                 *             "education": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "示例科技有限公司",
                 *                 "subtitle": "后端工程师",
                 *                 "startDate": {
                 *                   "year": 2023,
                 *                   "month": 1
                 *                 },
                 *                 "endDate": null,
                 *                 "current": true,
                 *                 "bullets": [
                 *                   "将批处理耗时从 30 分钟降至 12 分钟"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "skills": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "工程技能",
                 *                 "subtitle": "",
                 *                 "startDate": null,
                 *                 "endDate": null,
                 *                 "current": false,
                 *                 "bullets": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "certifications": [],
                 *             "awards": [],
                 *             "languages": [],
                 *             "customSections": []
                 *           }
                 *         },
                 *         "jd": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "title": "后端工程师",
                 *           "company": "合成招聘公司",
                 *           "rawText": "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
                 *           "responsibilities": [
                 *             "开发可靠服务"
                 *           ],
                 *           "requirements": [
                 *             "熟悉 TypeScript"
                 *           ],
                 *           "preferredQualifications": [],
                 *           "hardSkills": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ],
                 *           "softSkills": [
                 *             "沟通协作"
                 *           ],
                 *           "education": [
                 *             "本科及以上学历"
                 *           ],
                 *           "experienceYears": {
                 *             "minimumYears": 3,
                 *             "maximumYears": null,
                 *             "rawText": "3 年以上"
                 *           },
                 *           "languageRequirements": [
                 *             "英语可读写"
                 *           ],
                 *           "keywords": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ]
                 *         },
                 *         "strategy": {
                 *           "targetLength": 2,
                 *           "targetLanguage": "zh-CN"
                 *         }
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["MatchReportRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "reportVersion": "2.0.0",
                     *         "score": 82,
                     *         "scoring": {
                     *           "weights": {
                     *             "keyword": 0.4,
                     *             "evidence": 0.6
                     *           },
                     *           "explanation": "分数仅表示输入间覆盖度。",
                     *           "noHiringProbability": true
                     *         },
                     *         "basicFit": [
                     *           {
                     *             "criterion": "技术栈",
                     *             "status": "met",
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ]
                     *           }
                     *         ],
                     *         "keywordCoverage": {
                     *           "covered": [
                     *             "TypeScript"
                     *           ],
                     *           "weak": [
                     *             "Node.js"
                     *           ],
                     *           "missing": []
                     *         },
                     *         "capabilities": [
                     *           {
                     *             "capability": "性能优化",
                     *             "status": "demonstrated",
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ]
                     *           }
                     *         ],
                     *         "risks": [],
                     *         "strategies": [
                     *           "突出性能优化证据"
                     *         ],
                     *         "questions": []
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API07SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api08: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "input": {
                 *         "resume": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "content": {
                 *             "basics": {
                 *               "fullName": "林示例",
                 *               "headline": "后端工程师",
                 *               "email": "synthetic@example.invalid",
                 *               "phone": null,
                 *               "location": "上海",
                 *               "summary": "专注于可靠的服务端工程。",
                 *               "links": []
                 *             },
                 *             "targetRoles": [
                 *               "后端工程师"
                 *             ],
                 *             "work": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "示例科技有限公司",
                 *                 "subtitle": "后端工程师",
                 *                 "startDate": {
                 *                   "year": 2023,
                 *                   "month": 1
                 *                 },
                 *                 "endDate": null,
                 *                 "current": true,
                 *                 "bullets": [
                 *                   "将批处理耗时从 30 分钟降至 12 分钟"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "projects": [],
                 *             "education": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "示例科技有限公司",
                 *                 "subtitle": "后端工程师",
                 *                 "startDate": {
                 *                   "year": 2023,
                 *                   "month": 1
                 *                 },
                 *                 "endDate": null,
                 *                 "current": true,
                 *                 "bullets": [
                 *                   "将批处理耗时从 30 分钟降至 12 分钟"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "skills": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "工程技能",
                 *                 "subtitle": "",
                 *                 "startDate": null,
                 *                 "endDate": null,
                 *                 "current": false,
                 *                 "bullets": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "certifications": [],
                 *             "awards": [],
                 *             "languages": [],
                 *             "customSections": []
                 *           }
                 *         },
                 *         "jd": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "title": "后端工程师",
                 *           "company": "合成招聘公司",
                 *           "rawText": "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
                 *           "responsibilities": [
                 *             "开发可靠服务"
                 *           ],
                 *           "requirements": [
                 *             "熟悉 TypeScript"
                 *           ],
                 *           "preferredQualifications": [],
                 *           "hardSkills": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ],
                 *           "softSkills": [
                 *             "沟通协作"
                 *           ],
                 *           "education": [
                 *             "本科及以上学历"
                 *           ],
                 *           "experienceYears": {
                 *             "minimumYears": 3,
                 *             "maximumYears": null,
                 *             "rawText": "3 年以上"
                 *           },
                 *           "languageRequirements": [
                 *             "英语可读写"
                 *           ],
                 *           "keywords": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ]
                 *         },
                 *         "strategy": {
                 *           "targetLength": 2,
                 *           "emphasis": [
                 *             "性能"
                 *           ],
                 *           "immutableFieldPaths": [
                 *             "/work/0/title"
                 *           ]
                 *         }
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["ResumeRewriteRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "proposals": [
                     *           {
                     *             "proposalId": "77777777-7777-4777-8777-777777777777",
                     *             "targetField": "/work/0/bullets/0",
                     *             "originalText": "将批处理耗时从 30 分钟降至 12 分钟",
                     *             "suggestedText": "优化批处理流程，将耗时从 30 分钟降至 12 分钟。",
                     *             "question": null,
                     *             "reason": "突出可量化结果",
                     *             "jdRequirement": "性能优化经验",
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ],
                     *             "evidenceLevel": "E2",
                     *             "riskFlags": [],
                     *             "normalizedOnly": false
                     *           }
                     *         ],
                     *         "missingScopes": [],
                     *         "rejectedE4Count": 0,
                     *         "warnings": []
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API08SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api09: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "input": {
                 *         "jd": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "title": "后端工程师",
                 *           "company": "合成招聘公司",
                 *           "rawText": "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
                 *           "responsibilities": [
                 *             "开发可靠服务"
                 *           ],
                 *           "requirements": [
                 *             "熟悉 TypeScript"
                 *           ],
                 *           "preferredQualifications": [],
                 *           "hardSkills": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ],
                 *           "softSkills": [
                 *             "沟通协作"
                 *           ],
                 *           "education": [
                 *             "本科及以上学历"
                 *           ],
                 *           "experienceYears": {
                 *             "minimumYears": 3,
                 *             "maximumYears": null,
                 *             "rawText": "3 年以上"
                 *           },
                 *           "languageRequirements": [
                 *             "英语可读写"
                 *           ],
                 *           "keywords": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ]
                 *         },
                 *         "resumeSummary": "后端工程师",
                 *         "count": 1,
                 *         "categories": [
                 *           "technical"
                 *         ],
                 *         "difficulty": "medium"
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["QuestionGenerateRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "candidates": [
                     *           {
                     *             "candidateId": "66666666-6666-4666-8666-666666666666",
                     *             "question": "请介绍一个 TypeScript API 设计案例。",
                     *             "rationale": "对应岗位的 TypeScript 与 API 设计要求",
                     *             "category": "technical",
                     *             "difficulty": "medium",
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "jd",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": null,
                     *                 "fieldPath": "/rawText",
                     *                 "quote": "TypeScript 与 API 设计经验",
                     *                 "range": null
                     *               }
                     *             ]
                     *           }
                     *         ]
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API09SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api10: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "input": {
                 *         "resume": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "content": {
                 *             "basics": {
                 *               "fullName": "林示例",
                 *               "headline": "后端工程师",
                 *               "email": "synthetic@example.invalid",
                 *               "phone": null,
                 *               "location": "上海",
                 *               "summary": "专注于可靠的服务端工程。",
                 *               "links": []
                 *             },
                 *             "targetRoles": [
                 *               "后端工程师"
                 *             ],
                 *             "work": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "示例科技有限公司",
                 *                 "subtitle": "后端工程师",
                 *                 "startDate": {
                 *                   "year": 2023,
                 *                   "month": 1
                 *                 },
                 *                 "endDate": null,
                 *                 "current": true,
                 *                 "bullets": [
                 *                   "将批处理耗时从 30 分钟降至 12 分钟"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "projects": [],
                 *             "education": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "示例科技有限公司",
                 *                 "subtitle": "后端工程师",
                 *                 "startDate": {
                 *                   "year": 2023,
                 *                   "month": 1
                 *                 },
                 *                 "endDate": null,
                 *                 "current": true,
                 *                 "bullets": [
                 *                   "将批处理耗时从 30 分钟降至 12 分钟"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "skills": [
                 *               {
                 *                 "itemId": "33333333-3333-4333-8333-333333333333",
                 *                 "title": "工程技能",
                 *                 "subtitle": "",
                 *                 "startDate": null,
                 *                 "endDate": null,
                 *                 "current": false,
                 *                 "bullets": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "keywords": [
                 *                   "TypeScript",
                 *                   "Node.js"
                 *                 ],
                 *                 "details": {}
                 *               }
                 *             ],
                 *             "certifications": [],
                 *             "awards": [],
                 *             "languages": [],
                 *             "customSections": []
                 *           }
                 *         },
                 *         "jd": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "title": "后端工程师",
                 *           "company": "合成招聘公司",
                 *           "rawText": "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
                 *           "responsibilities": [
                 *             "开发可靠服务"
                 *           ],
                 *           "requirements": [
                 *             "熟悉 TypeScript"
                 *           ],
                 *           "preferredQualifications": [],
                 *           "hardSkills": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ],
                 *           "softSkills": [
                 *             "沟通协作"
                 *           ],
                 *           "education": [
                 *             "本科及以上学历"
                 *           ],
                 *           "experienceYears": {
                 *             "minimumYears": 3,
                 *             "maximumYears": null,
                 *             "rawText": "3 年以上"
                 *           },
                 *           "languageRequirements": [
                 *             "英语可读写"
                 *           ],
                 *           "keywords": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ]
                 *         },
                 *         "targetDurationSec": 60,
                 *         "tone": "专业",
                 *         "focus": [
                 *           "性能优化"
                 *         ]
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["SelfIntroGenerateRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "draft": "您好，我是林示例，专注于后端工程与性能优化。",
                     *         "estimatedDurationSec": 55,
                     *         "evidenceRefs": [
                     *           {
                     *             "entityType": "resume",
                     *             "entityId": "22222222-2222-4222-8222-222222222222",
                     *             "itemId": "33333333-3333-4333-8333-333333333333",
                     *             "fieldPath": "/work/0/bullets/0",
                     *             "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *             "range": null
                     *           }
                     *         ],
                     *         "pendingConfirmations": []
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API10SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api11: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "input": {
                 *         "sessionSummary": "已完成一题",
                 *         "interviewPlan": [
                 *           "性能优化"
                 *         ],
                 *         "recentTurns": [
                 *           {
                 *             "turnId": "88888888-8888-4888-8888-888888888888",
                 *             "question": "请介绍一个性能优化案例。",
                 *             "answer": "我将批处理耗时从 30 分钟降至 12 分钟。",
                 *             "feedback": null,
                 *             "askedAt": "2026-08-14T08:00:00Z",
                 *             "answeredAt": "2026-08-14T08:01:00Z"
                 *           }
                 *         ],
                 *         "currentQuestion": "请介绍一个性能优化案例。",
                 *         "currentAnswer": "我将批处理耗时从 30 分钟降至 12 分钟。",
                 *         "jd": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "title": "后端工程师",
                 *           "company": "合成招聘公司",
                 *           "rawText": "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
                 *           "responsibilities": [
                 *             "开发可靠服务"
                 *           ],
                 *           "requirements": [
                 *             "熟悉 TypeScript"
                 *           ],
                 *           "preferredQualifications": [],
                 *           "hardSkills": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ],
                 *           "softSkills": [
                 *             "沟通协作"
                 *           ],
                 *           "education": [
                 *             "本科及以上学历"
                 *           ],
                 *           "experienceYears": {
                 *             "minimumYears": 3,
                 *             "maximumYears": null,
                 *             "rawText": "3 年以上"
                 *           },
                 *           "languageRequirements": [
                 *             "英语可读写"
                 *           ],
                 *           "keywords": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ]
                 *         },
                 *         "resumeFacts": "将批处理耗时从 30 分钟降至 12 分钟"
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["InterviewNextTurnRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "action": "nextQuestion",
                     *         "question": "你如何验证优化没有引入回归？",
                     *         "feedback": "回答包含量化结果。",
                     *         "evidenceRefs": [
                     *           {
                     *             "entityType": "interviewTurn",
                     *             "entityId": "88888888-8888-4888-8888-888888888888",
                     *             "itemId": null,
                     *             "fieldPath": "/answer",
                     *             "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *             "range": null
                     *           }
                     *         ],
                     *         "contextTruncated": false,
                     *         "warnings": []
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API11SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api12: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json" | "text/event-stream";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                /**
                 * @example {
                 *       "provider": {
                 *         "providerId": "kimi",
                 *         "model": "synthetic-model",
                 *         "parameters": {}
                 *       },
                 *       "outputLanguage": "zh-CN",
                 *       "input": {
                 *         "sessionId": "55555555-5555-4555-8555-555555555555",
                 *         "partial": false,
                 *         "jd": {
                 *           "id": "22222222-2222-4222-8222-222222222222",
                 *           "title": "后端工程师",
                 *           "company": "合成招聘公司",
                 *           "rawText": "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
                 *           "responsibilities": [
                 *             "开发可靠服务"
                 *           ],
                 *           "requirements": [
                 *             "熟悉 TypeScript"
                 *           ],
                 *           "preferredQualifications": [],
                 *           "hardSkills": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ],
                 *           "softSkills": [
                 *             "沟通协作"
                 *           ],
                 *           "education": [
                 *             "本科及以上学历"
                 *           ],
                 *           "experienceYears": {
                 *             "minimumYears": 3,
                 *             "maximumYears": null,
                 *             "rawText": "3 年以上"
                 *           },
                 *           "languageRequirements": [
                 *             "英语可读写"
                 *           ],
                 *           "keywords": [
                 *             "TypeScript",
                 *             "Node.js"
                 *           ]
                 *         },
                 *         "resumeFacts": "将批处理耗时从 30 分钟降至 12 分钟",
                 *         "turns": [
                 *           {
                 *             "turnId": "88888888-8888-4888-8888-888888888888",
                 *             "question": "请介绍一个性能优化案例。",
                 *             "answer": "我将批处理耗时从 30 分钟降至 12 分钟。",
                 *             "feedback": null,
                 *             "askedAt": "2026-08-14T08:00:00Z",
                 *             "answeredAt": "2026-08-14T08:01:00Z"
                 *           }
                 *         ]
                 *       }
                 *     }
                 */
                "application/json": components["schemas"]["InterviewReportRequest.schema"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "requestId": "11111111-1111-4111-8111-111111111111",
                     *       "data": {
                     *         "partial": false,
                     *         "insufficientInformation": false,
                     *         "overallScores": [
                     *           {
                     *             "dimension": "relevance",
                     *             "score": 80,
                     *             "insufficientInformation": false,
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "interviewTurn",
                     *                 "entityId": "88888888-8888-4888-8888-888888888888",
                     *                 "itemId": null,
                     *                 "fieldPath": "/answer",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ],
                     *             "action": "补充约束条件与验证方法。"
                     *           },
                     *           {
                     *             "dimension": "structure",
                     *             "score": 80,
                     *             "insufficientInformation": false,
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "interviewTurn",
                     *                 "entityId": "88888888-8888-4888-8888-888888888888",
                     *                 "itemId": null,
                     *                 "fieldPath": "/answer",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ],
                     *             "action": "补充约束条件与验证方法。"
                     *           },
                     *           {
                     *             "dimension": "factualCredibility",
                     *             "score": 80,
                     *             "insufficientInformation": false,
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "interviewTurn",
                     *                 "entityId": "88888888-8888-4888-8888-888888888888",
                     *                 "itemId": null,
                     *                 "fieldPath": "/answer",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ],
                     *             "action": "补充约束条件与验证方法。"
                     *           },
                     *           {
                     *             "dimension": "evidenceSufficiency",
                     *             "score": 80,
                     *             "insufficientInformation": false,
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "interviewTurn",
                     *                 "entityId": "88888888-8888-4888-8888-888888888888",
                     *                 "itemId": null,
                     *                 "fieldPath": "/answer",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ],
                     *             "action": "补充约束条件与验证方法。"
                     *           },
                     *           {
                     *             "dimension": "jobFit",
                     *             "score": 80,
                     *             "insufficientInformation": false,
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "interviewTurn",
                     *                 "entityId": "88888888-8888-4888-8888-888888888888",
                     *                 "itemId": null,
                     *                 "fieldPath": "/answer",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ],
                     *             "action": "补充约束条件与验证方法。"
                     *           },
                     *           {
                     *             "dimension": "clarity",
                     *             "score": 80,
                     *             "insufficientInformation": false,
                     *             "evidenceRefs": [
                     *               {
                     *                 "entityType": "interviewTurn",
                     *                 "entityId": "88888888-8888-4888-8888-888888888888",
                     *                 "itemId": null,
                     *                 "fieldPath": "/answer",
                     *                 "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                 "range": null
                     *               }
                     *             ],
                     *             "action": "补充约束条件与验证方法。"
                     *           }
                     *         ],
                     *         "perTurn": [
                     *           {
                     *             "turnId": "88888888-8888-4888-8888-888888888888",
                     *             "scores": [
                     *               {
                     *                 "dimension": "relevance",
                     *                 "score": 80,
                     *                 "insufficientInformation": false,
                     *                 "evidenceRefs": [
                     *                   {
                     *                     "entityType": "interviewTurn",
                     *                     "entityId": "88888888-8888-4888-8888-888888888888",
                     *                     "itemId": null,
                     *                     "fieldPath": "/answer",
                     *                     "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                     "range": null
                     *                   }
                     *                 ],
                     *                 "action": "补充约束条件与验证方法。"
                     *               },
                     *               {
                     *                 "dimension": "structure",
                     *                 "score": 80,
                     *                 "insufficientInformation": false,
                     *                 "evidenceRefs": [
                     *                   {
                     *                     "entityType": "interviewTurn",
                     *                     "entityId": "88888888-8888-4888-8888-888888888888",
                     *                     "itemId": null,
                     *                     "fieldPath": "/answer",
                     *                     "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                     "range": null
                     *                   }
                     *                 ],
                     *                 "action": "补充约束条件与验证方法。"
                     *               },
                     *               {
                     *                 "dimension": "factualCredibility",
                     *                 "score": 80,
                     *                 "insufficientInformation": false,
                     *                 "evidenceRefs": [
                     *                   {
                     *                     "entityType": "interviewTurn",
                     *                     "entityId": "88888888-8888-4888-8888-888888888888",
                     *                     "itemId": null,
                     *                     "fieldPath": "/answer",
                     *                     "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                     "range": null
                     *                   }
                     *                 ],
                     *                 "action": "补充约束条件与验证方法。"
                     *               },
                     *               {
                     *                 "dimension": "evidenceSufficiency",
                     *                 "score": 80,
                     *                 "insufficientInformation": false,
                     *                 "evidenceRefs": [
                     *                   {
                     *                     "entityType": "interviewTurn",
                     *                     "entityId": "88888888-8888-4888-8888-888888888888",
                     *                     "itemId": null,
                     *                     "fieldPath": "/answer",
                     *                     "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                     "range": null
                     *                   }
                     *                 ],
                     *                 "action": "补充约束条件与验证方法。"
                     *               },
                     *               {
                     *                 "dimension": "jobFit",
                     *                 "score": 80,
                     *                 "insufficientInformation": false,
                     *                 "evidenceRefs": [
                     *                   {
                     *                     "entityType": "interviewTurn",
                     *                     "entityId": "88888888-8888-4888-8888-888888888888",
                     *                     "itemId": null,
                     *                     "fieldPath": "/answer",
                     *                     "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                     "range": null
                     *                   }
                     *                 ],
                     *                 "action": "补充约束条件与验证方法。"
                     *               },
                     *               {
                     *                 "dimension": "clarity",
                     *                 "score": 80,
                     *                 "insufficientInformation": false,
                     *                 "evidenceRefs": [
                     *                   {
                     *                     "entityType": "interviewTurn",
                     *                     "entityId": "88888888-8888-4888-8888-888888888888",
                     *                     "itemId": null,
                     *                     "fieldPath": "/answer",
                     *                     "quote": "将批处理耗时从 30 分钟降至 12 分钟",
                     *                     "range": null
                     *                   }
                     *                 ],
                     *                 "action": "补充约束条件与验证方法。"
                     *               }
                     *             ],
                     *             "quotedAnswerExcerpt": "我将批处理耗时从 30 分钟降至 12 分钟。",
                     *             "actions": [
                     *               "补充验证方法"
                     *             ]
                     *           }
                     *         ],
                     *         "strengths": [
                     *           "结果量化清晰"
                     *         ],
                     *         "risks": [],
                     *         "actions": [
                     *           "补充约束与验证"
                     *         ],
                     *         "recommendedQuestions": [
                     *           "如何验证回归？"
                     *         ],
                     *         "hiringProbabilityIncluded": false
                     *       },
                     *       "warnings": [],
                     *       "provider": "kimi",
                     *       "model": "synthetic-model",
                     *       "promptVersion": "2.0.0-prompt.1",
                     *       "usage": {
                     *         "inputTokens": 10,
                     *         "outputTokens": 20,
                     *         "totalTokens": 30
                     *       }
                     *     }
                     */
                    "application/json": components["schemas"]["API12SuccessResponse.schema"];
                    "text/event-stream": string;
                };
            };
            /** @description Contract error */
            400: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            401: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            402: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            403: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            413: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            415: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            422: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            429: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            500: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            502: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Contract error */
            504: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    healthLive: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Process liveness */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthStatus.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    healthReady: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Contract and component readiness */
            200: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthStatus.schema"];
                };
            };
            /** @description Contract error */
            503: {
                headers: {
                    "X-Contract-Version": "2.0.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
    api13: {
        parameters: {
            query?: never;
            header?: {
                "X-Request-Id"?: string;
                Accept?: "application/json";
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ResumeComposeRequest.schema"];
            };
        };
        responses: {
            /** @description Complete schema and fact-validated result only */
            200: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["API13SuccessResponse.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            400: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            401: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            402: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            403: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            413: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            422: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            429: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            500: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            502: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            503: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
            /** @description Existing shared ErrorEnvelope and error catalog semantics */
            504: {
                headers: {
                    "X-Contract-Version": "2.1.0";
                    "X-Request-Id": string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope.schema"];
                };
            };
        };
    };
}
