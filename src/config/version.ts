/**
 * 站点版本号。
 *
 * 格式：`x.x.x-<scope>-<channel>`
 *   - scope：这段改动属于哪儿（web / api / docs ...）
 *   - channel：alpha / beta / stable
 *
 * 每次推送都要改这里，按改动大小定段位：
 *   - 修 bug、改文案、调样式        → patch（x.x.Z）
 *   - 新功能、新页面、明显的行为变化   → minor（x.Y.0）
 *   - 重构、破坏性改版、整体换设计     → major（X.0.0）
 *
 * 后端 sakurain-api 的版本独立维护，页脚通过 /api/health 读取展示。
 */
export const APP_VERSION = '0.4.1-web-stable';

/** 后端接口地址，页脚读版本号、友链页拉状态都用它 */
export const API_BASE = 'https://api.sakurain.net';
