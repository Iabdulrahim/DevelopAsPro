"use client";

import type { ComponentType } from "react";
import * as W1 from "../abp/w1";
import * as W2 from "../abp/w2";
import * as W3 from "../abp/w3";
import * as W4 from "../abp/w4";
import * as W5 from "../abp/w5";
import * as S1 from "./session1";
import * as S2 from "./session2";
import * as S3 from "./session3";
import * as S4 from "./session4";

/** Step id (lib/course.ts for QIIB, lib/abp/course.ts for ABP) → the component that renders its body. */
const REGISTRY: Record<string, ComponentType> = {
  // QIIB Advanced
  "s1-choose-problem": S1.ChooseProblem,
  "s1-discuss-problem": S1.DiscussProblem,
  "s1-final-idea": S1.FinalIdea,
  "s1-discuss-plan": S1.DiscussPlan,
  "s1-project-plan": S1.ProjectPlan,
  "s1-design": S1.Design,
  "s1-build-frontend": S1.BuildFrontend,
  "s2-review-plan": S2.ReviewPlan,
  "s2-backend-plan": S2.BackendPlan,
  "s2-implement-backend": S2.ImplementBackend,
  "s2-first-feature": S2.FirstFeature,
  "s2-remaining-features": S2.RemainingFeatures,
  "s3-self-test": S3.SelfTest,
  "s3-peer-test": S3.PeerTest,
  "s3-fix": S3.Fix,
  "s3-final-improvement": S3.FinalImprovement,
  "s3-launch": S3.Launch,
  "s4-presentation-preferences": S4.PresentationPreferences,
  "s4-presentation-content": S4.PresentationContentStep,
  "s4-generate-pptx": S4.GeneratePptx,
  "s4-practice": S4.Practice,
  "s4-submit": S4.Submit,

  // ABP — Workshop 1 (App Builder)
  "abp-idea-choose": W1.ChooseIdea,
  "abp-idea-refine": W1.RefineIdea,
  "abp-pages": W1.PlanPages,
  "abp-layouts": W1.LayoutBuilder,
  "abp-theme": W1.CustomizeDesign,
  "abp-design-prompts": W1.DesignPrompts,
  "abp-design-upload": W1.UploadDesigns,
  // Workshop 2
  "abp-fe-review": W2.ReviewDesign,
  "abp-fe-prepare": W2.PrepareFrontend,
  "abp-fe-prompt": W2.FrontendPrompt,
  "abp-fe-checklist": W2.FrontendChecklist,
  "abp-fe-improve": W2.ReviewImprove,
  // Workshop 3
  "abp-db-data": W3.IdentifyData,
  "abp-db-schema": W3.SchemaBuilder,
  "abp-db-diagram": W3.DatabaseDiagram,
  "abp-db-prompt": W3.DatabasePrompt,
  "abp-db-checklist": W3.DatabaseChecklist,
  // Workshop 4
  "abp-api-flow": W4.DataFlow,
  "abp-api-plan": W4.ApiPlanner,
  "abp-api-prompts": W4.BackendPrompts,
  "abp-api-core": W4.CoreFeature,
  "abp-api-verify": W4.ConnectVerify,
  // Workshop 5
  "abp-test-self": W5.SelfTest,
  "abp-test-improve": W5.TestImprove,
  "abp-deploy": W5.Deploy,
  "abp-present": W5.Presentation,
  "abp-submit": W5.Submit,
};

/** Every registered step id (checked by tests against the course definitions). */
export const REGISTERED_STEP_IDS = Object.keys(REGISTRY);

export function StepBody({ id }: { id: string }) {
  const Component = REGISTRY[id];
  if (!Component) return <p>This step is not available.</p>;
  return <Component />;
}
