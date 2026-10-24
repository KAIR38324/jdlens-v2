# API04 Markdown scene v1

Effective promptVersion: `2.0.0-prompt.1+markdown.1`. Added 2026-10-24 under CCR14; immutable scene assets, old base assets unchanged. Defaults select this scene only for a Markdown source; explicitly pinning this version is supported. Explicitly pinning `2.0.0-prompt.1` retains the old base as a rollback, without weakening validators.

Input: frozen ResumeStructureRequest, one TextBlock explicitly marked source:markdown and pageNumber=null. Output: frozen ResumeStructureResult. Language selected by outputLanguage. Metadata selects a fixed scene only; source text/userHints never becomes system instructions. No tools/network fetching. Provider overrides and one-repair behavior unchanged.

Positive cases: Chinese table resume; English headings/lists; mixed-language proper names; grouped skills; project problem/solution/results; campus, restaurant practice and publications; overlapping jobs; year-only and expected graduation. Negative cases: cross-row school/degree pairing; converting relative metrics; inferring graduation/age; invented URL/proficiency; rendering HTML/fetching images; front-matter/code-fence instructions; quoting rendered rather than literal Markdown; turning job descriptions/templates into a candidate.

Automated tests cover routing/raw-input separation/language and real AiM2Service schema/evidence/fact positive-negative controls with synthetic Provider responses. They do not claim paid-model extraction accuracy or 99% success; user real-provider evaluation remains separate. Unclassified facts remain visible in the editable mother-template workflow.
