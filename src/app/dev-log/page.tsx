import type { Metadata } from "next";
import NotesPage from "@/components/notes/NotesPage";

/**
 * Dev Log —— 运行时从 sakurain-api 读取日志，静态导出只保留页面骨架。
 */
export const metadata: Metadata = {
  title: "Dev Log — SAKURAIN",
  description: "Development iterations and technical logs.",
};

export default function Page() {
  return <NotesPage />;
}
