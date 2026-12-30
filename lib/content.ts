import build from "@/content/build.json";
import departments from "@/content/departments.json";
import stats from "@/content/stats.json";
import timeline from "@/content/timeline.json";
import type { BuildStep, Department, Milestone, Stats } from "./types";

// The page (first render) and the API routes both read through these.
// To move content to a CMS or database, change only this file.
export const getTimeline = async (): Promise<Milestone[]> => timeline;
export const getBuildSteps = async (): Promise<BuildStep[]> => build;
export const getDepartments = async (): Promise<Department[]> => departments;
export const getStats = async (): Promise<Stats> => stats;
