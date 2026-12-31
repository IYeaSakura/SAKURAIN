import { Suspense } from 'react';

import DocsRuntime from '@/components/docs/DocsRuntime';

/**
 * 文档阅读页（查询串形式）。
 *
 * 放在 /doc 而不是 /docs/read：EdgeOne 的 /docs/:category rewrite 会把
 * /docs/read 自身也匹配成“分类 = read”，结果又绕回 /docs/read，页面拿不到
 * 查询参数就渲染成首页。路径挪出 /docs 前缀就不会再被改写命中。
 */
export default function DocReadPage() {
  return (
    <Suspense fallback={null}>
      <DocsRuntime />
    </Suspense>
  );
}
