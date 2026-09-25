"use client";

import type { ComponentType } from "react";
import * as S1 from "./session1";
import * as S2 from "./session2";
import * as S3 from "./session3";
import * as S4 from "./session4";

/** Step id (lib/course.ts) → the component that renders its body. */
const REGISTRY: Record<string, ComponentType> = {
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
};

export function StepBody({ id }: { id: string }) {
  const Component = REGISTRY[id];
  if (!Component) return <p>This step is not available.</p>;
  return <Component />;
}
