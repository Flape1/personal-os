import type { IconType } from "react-icons";
import { LuBookOpen, LuBrain, LuBriefcase, LuCamera, LuCode, LuDumbbell, LuFlaskConical, LuGlobe, LuGraduationCap, LuHeart, LuHouse, LuMusic, LuPalette, LuPen, LuRocket, LuStar } from "react-icons/lu";

/** Icon keys stored on a project (`Project.icon`) and the component each one renders. */
export const PROJECT_ICONS: Record<string, IconType> = {
  grad: LuGraduationCap,
  book: LuBookOpen,
  code: LuCode,
  briefcase: LuBriefcase,
  rocket: LuRocket,
  brain: LuBrain,
  flask: LuFlaskConical,
  pen: LuPen,
  palette: LuPalette,
  dumbbell: LuDumbbell,
  heart: LuHeart,
  home: LuHouse,
  music: LuMusic,
  camera: LuCamera,
  globe: LuGlobe,
  star: LuStar,
};
