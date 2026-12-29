import { useEffect, useMemo } from "react";
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import AppRoot from "@/AppRoot";
import { paths } from "@/app/router/paths";
import { usePlanStore } from "@/store";

export default function EditorPage({ preview = false }: { preview?: boolean }) {
  const { projectId } = useParams(),
    location = useLocation(),
    navigate = useNavigate();
  const projects = usePlanStore((state) => state.projects),
    openProject = usePlanStore((state) => state.openProject);
  const project = useMemo(
    () => projects.find((item) => item.id === projectId),
    [projects, projectId],
  );
  const activeId = usePlanStore(state => state.activeProjectId);
  const projectExists = Boolean(project);
  const view = location.pathname.endsWith("/3d") ? "3d" : "2d";
  useEffect(() => {
    if (projectId && projectExists) openProject(projectId);
  }, [openProject, projectExists, projectId]);
  if (!projectId || !project) {
    const replacement = projects.find(item => item.id === activeId);
    return <Navigate replace to={replacement ? paths.editor(replacement.id, view) : paths.projects} />;
  }
  if (preview)
    return (
      <div className="preview-mode">
        <div className="preview-notice">
          Visualização do projeto ·{" "}
          <button onClick={() => navigate(paths.editor(projectId))}>
            Abrir editor
          </button>
        </div>
        <AppRoot initialView="3d" />
      </div>
    );
  return (
    <AppRoot
      initialView={view}
      onViewChange={(next) =>
        navigate(paths.editor(projectId, next), { replace: true })
      }
    />
  );
}
