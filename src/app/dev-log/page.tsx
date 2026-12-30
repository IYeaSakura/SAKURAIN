import type { Metadata } from 'next';

import NotesPage from '@/components/notes/NotesPage';
import { buildMetadata } from '@/lib/seo';

/**
 * /dev-log —— 开发日志时间线。
 *
 * 内容全部来自后端 `/api/notes`，客户端按月份与难度筛选。
 * 之前这一步被并入 /system 运行面板，但日志正文并没有搬过去，
 * 结果 500 多条日志只剩终端 `notes` 命令能看到，这里恢复成独立页面。
 */
export const metadata: Metadata = buildMetadata({
  title: 'Dev Log',
  description: '开发迭代记录与技术日志：Web、算法、量化系统和基础设施。',
  path: '/dev-log',
});

export default function Page() {
  return <NotesPage />;
}
