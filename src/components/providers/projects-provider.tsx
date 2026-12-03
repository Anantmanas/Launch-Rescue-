"use client";

import * as React from "react";
import type { Project } from "@/lib/types";

interface ProjectsContextValue {
  projects: Project[];
  hydrated: boolean;
  prependProject: (project: Project) => void;
  upsertProject: (project: Project) => void;
  getProject: (id: string) => Project | undefined;
}

const ProjectsContext = React.createContext<ProjectsContextValue | null>(null);

export function ProjectsProvider({
  initialProjects,
  children,
}: {
  initialProjects: Project[];
  children: React.ReactNode;
}) {
  const [override, setOverride] = React.useState<{
    base: Project[];
    items: Project[];
  } | null>(null);

  const projects =
    override && override.base === initialProjects
      ? override.items
      : initialProjects;

  const prependProject = React.useCallback(
    (project: Project) => {
      setOverride((prev) => {
        const current =
          prev && prev.base === initialProjects ? prev.items : initialProjects;
        return {
          base: initialProjects,
          items: [project, ...current.filter((item) => item.id !== project.id)],
        };
      });
    },
    [initialProjects],
  );

  const upsertProject = React.useCallback(
    (project: Project) => {
      setOverride((prev) => {
        const current =
          prev && prev.base === initialProjects ? prev.items : initialProjects;
        const exists = current.some((item) => item.id === project.id);
        return {
          base: initialProjects,
          items: exists
            ? current.map((item) => (item.id === project.id ? project : item))
            : [project, ...current],
        };
      });
    },
    [initialProjects],
  );

  const value = React.useMemo<ProjectsContextValue>(
    () => ({
      projects,
      hydrated: true,
      prependProject,
      upsertProject,
      getProject: (id) => projects.find((project) => project.id === id),
    }),
    [projects, prependProject, upsertProject],
  );

  return (
    <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>
  );
}

export function useProjects(): ProjectsContextValue {
  const context = React.useContext(ProjectsContext);
  if (!context) {
    throw new Error("useProjects must be used inside ProjectsProvider");
  }
  return context;
}
