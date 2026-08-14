/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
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
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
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
                     *             "question": "请介绍一个性能优化案例。",
                     *             "rationale": "对应岗位技术要求",
                     *             "category": "technical",
                     *             "difficulty": "medium",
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
                     *             "entityType": "resume",
                     *             "entityId": "22222222-2222-4222-8222-222222222222",
                     *             "itemId": "33333333-3333-4333-8333-333333333333",
                     *             "fieldPath": "/work/0/bullets/0",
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
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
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
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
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
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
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
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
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
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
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
                     *                 "entityType": "resume",
                     *                 "entityId": "22222222-2222-4222-8222-222222222222",
                     *                 "itemId": "33333333-3333-4333-8333-333333333333",
                     *                 "fieldPath": "/work/0/bullets/0",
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
                     *                     "entityType": "resume",
                     *                     "entityId": "22222222-2222-4222-8222-222222222222",
                     *                     "itemId": "33333333-3333-4333-8333-333333333333",
                     *                     "fieldPath": "/work/0/bullets/0",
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
                     *                     "entityType": "resume",
                     *                     "entityId": "22222222-2222-4222-8222-222222222222",
                     *                     "itemId": "33333333-3333-4333-8333-333333333333",
                     *                     "fieldPath": "/work/0/bullets/0",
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
                     *                     "entityType": "resume",
                     *                     "entityId": "22222222-2222-4222-8222-222222222222",
                     *                     "itemId": "33333333-3333-4333-8333-333333333333",
                     *                     "fieldPath": "/work/0/bullets/0",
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
                     *                     "entityType": "resume",
                     *                     "entityId": "22222222-2222-4222-8222-222222222222",
                     *                     "itemId": "33333333-3333-4333-8333-333333333333",
                     *                     "fieldPath": "/work/0/bullets/0",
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
                     *                     "entityType": "resume",
                     *                     "entityId": "22222222-2222-4222-8222-222222222222",
                     *                     "itemId": "33333333-3333-4333-8333-333333333333",
                     *                     "fieldPath": "/work/0/bullets/0",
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
                     *                     "entityType": "resume",
                     *                     "entityId": "22222222-2222-4222-8222-222222222222",
                     *                     "itemId": "33333333-3333-4333-8333-333333333333",
                     *                     "fieldPath": "/work/0/bullets/0",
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
}
