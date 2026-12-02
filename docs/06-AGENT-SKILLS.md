# Kiểm kê và định tuyến Agent Skills — 02/12/2026

Danh mục được lấy từ các `SKILL.md` trên đĩa. Công cụ chỉ đọc metadata/nội dung, không import hoặc chạy helper của Skill. Một Skill có thể thuộc nhiều nhóm. Đây là kiểm kê và kiểm tra metadata; chưa rà an toàn mọi helper hay kiểm chứng mọi lời khuyên trong thư viện.

## Phạm vi

| Vị trí | Số Skill |
| --- | ---: |
| Project `.agents/skills` | 134 |
| Người dùng `~/.agents/skills` | 1 |
| Người dùng `~/.codex/skills`, gồm `.system` | 6 |

Tổng **141 Skill**; metadata lỗi: **0**; chưa phân loại: **0**; trùng tên bị che: **0**. Trong đó: **53** dùng khi đúng chuyên môn, **26** chỉ khi nhiệm vụ yêu cầu, **56** dành cho engine/nền tảng khác và **6** hỗ trợ công cụ/Skill.

Đã xét các thư mục project `.agents/skills`, `.codex/skills`, `.claude/skills`, `.gemini/skills`; `CODEX_HOME/skills` nếu được cấu hình; và các vị trí người dùng `.agents/skills`, `.codex/skills`, `.claude/skills`, `.gemini/skills`, `.gemini/antigravity/skills`, `.config/agents/skills`. Thư mục không tồn tại được bỏ qua; lỗi đọc được báo. Không quét mọi ổ đĩa, repo khác hoặc cache tải về: có `SKILL.md` trong cache không đồng nghĩa đang cài cho project/agent này.

`skills-lock.json` ghi 134 mục cùng nguồn/revision. Chưa xác minh thuật toán `computedHash`: so SHA-256 trực tiếp của `SKILL.md` cả bytes gốc lẫn LF đều không khớp, nhưng chưa đủ cơ sở kết luận nội dung bị thay đổi. `--list` xuất SHA-256 quan sát của từng `SKILL.md`, không xác thực nguồn hay bao phủ helper. Không chạy trình cài để thử.

## Cách dùng trước nhiệm vụ

```powershell
node tools/skill-router.cjs --check
node tools/skill-router.cjs --task "Sửa mất save khi reload" --file src/save.js --read
node tools/skill-router.cjs --task "Sửa sprite animation và UI mobile" --file src/char_visuals.js --file style.css
node tools/skill-router.cjs --list
```

`--task` đề xuất Skill theo từ khóa Việt/Anh và file; `--read` xuất toàn bộ các Skill được chọn để agent đọc. Agent phải xét ý định, phủ định và phạm vi thực tế, bỏ gợi ý thừa, bổ sung Skill cần thiết rồi đọc đầy đủ cùng tham chiếu liên quan. Công cụ không hiểu ngôn ngữ như mô hình và không cấp quyền thực thi. `AGENTS.md` yêu cầu agent gọi công cụ trước mỗi nhiệm vụ; không có daemon/hook hệ điều hành và không tác động runtime game.

Bản project được ưu tiên khi trùng tên. Skill thiếu/lỗi hoặc mới chưa phân loại được báo; không tự cài và không thay bằng engine khác. Khi thiếu Node, dùng bảng trong `AGENTS.md` và đọc file trực tiếp. Skill engine-neutral có thể chứa ví dụ Unity/Godot; chỉ áp dụng nguyên lý phù hợp sang Canvas/JavaScript, không đưa API của engine đó vào game.

Ví dụ: lỗi save/reload → `game-debug` + `save-systems` + `game-test`; âm thanh + sprite animation + UI mobile → `audio-design` + `create-game-assets` + `gamedev-game-feel-designer` + `game-ui-ux` cùng workflow triển khai. Git/commit/push dùng `AGENTS.md`. Chưa có Skill GitHub chuyên biệt; nhóm GitHub dưới đây gồm các Skill CI/release/store có liên quan, không phải tất cả đều dùng cho Git.

## Phân loại đầy đủ

Vị trí `project-agents/<path>` tương ứng `.agents/skills`; `user-agents/<path>` tương ứng `~/.agents/skills`; `user-codex/<path>` tương ứng `~/.codex/skills`. Các Skill hỗ trợ công cụ được xếp vào Game Architecture/Debugging theo vai trò quản lý agent.

### Game Design

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `card-game` | `project-agents/card-game/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `fps-shooter` | `project-agents/fps-shooter/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `game-development` | `project-agents/game-development/SKILL.md` | Dùng khi đúng chuyên môn |
| `game-docs` | `project-agents/game-docs/SKILL.md` | Dùng khi đúng chuyên môn |
| `game-jam` | `project-agents/game-jam/SKILL.md` | Dùng khi đúng chuyên môn |
| `game-plan` | `project-agents/game-plan/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-brief-coordinator` | `project-agents/gamedev-brief-coordinator/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-campaign-designer` | `project-agents/gamedev-campaign-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-combat-designer` | `project-agents/gamedev-combat-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-financial-growth-strategist` | `project-agents/gamedev-financial-growth-strategist/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-growth-designer` | `project-agents/gamedev-growth-designer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-liveops-designer` | `project-agents/gamedev-liveops-designer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-meta-progression-designer` | `project-agents/gamedev-meta-progression-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-monetization-designer` | `project-agents/gamedev-monetization-designer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-narrative-designer` | `project-agents/gamedev-narrative-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-producer` | `project-agents/gamedev-producer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-pvp-designer` | `project-agents/gamedev-pvp-designer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-script-writer` | `project-agents/gamedev-script-writer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-simulation-designer` | `project-agents/gamedev-simulation-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `platformer` | `project-agents/platformer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `prototype-fast` | `project-agents/prototype-fast/SKILL.md` | Dùng khi đúng chuyên môn |
| `puzzle` | `project-agents/puzzle/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `roguelike` | `project-agents/roguelike/SKILL.md` | Dùng khi đúng chuyên môn |
| `rpg` | `project-agents/rpg/SKILL.md` | Dùng khi đúng chuyên môn |
| `survival-crafting` | `project-agents/survival-crafting/SKILL.md` | Dùng khi đúng chuyên môn |
| `tower-defense` | `project-agents/tower-defense/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `visual-novel` | `project-agents/visual-novel/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |

### Gameplay

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `ai-behavior-trees-utility-ai` | `project-agents/ai-behavior-trees-utility-ai/SKILL.md` | Dùng khi đúng chuyên môn |
| `camera-systems` | `project-agents/camera-systems/SKILL.md` | Dùng khi đúng chuyên môn |
| `dialogue-systems` | `project-agents/dialogue-systems/SKILL.md` | Dùng khi đúng chuyên môn |
| `game-ai` | `project-agents/game-ai/SKILL.md` | Dùng khi đúng chuyên môn |
| `game-feel` | `project-agents/game-feel/SKILL.md` | Dùng khi đúng chuyên môn |
| `game-implement` | `project-agents/game-implement/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-game-feel-designer` | `project-agents/gamedev-game-feel-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `godot-2d-movement` | `project-agents/godot-2d-movement/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `godot-physics` | `project-agents/godot-physics/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `godot-signals-groups` | `project-agents/godot-signals-groups/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `input-systems` | `project-agents/input-systems/SKILL.md` | Dùng khi đúng chuyên môn |
| `phaser-arcade-physics` | `project-agents/phaser-arcade-physics/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `physics-tuning` | `project-agents/physics-tuning/SKILL.md` | Dùng khi đúng chuyên môn |
| `roblox-characters` | `project-agents/roblox-characters/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `roblox-luau` | `project-agents/roblox-luau/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `roblox-networking` | `project-agents/roblox-networking/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `roblox-physics` | `project-agents/roblox-physics/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `roblox-simulator-economy` | `project-agents/roblox-simulator-economy/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unity-csharp-scripting` | `project-agents/unity-csharp-scripting/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unity-input-system` | `project-agents/unity-input-system/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unity-navmesh` | `project-agents/unity-navmesh/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unity-physics` | `project-agents/unity-physics/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unreal-behavior-trees` | `project-agents/unreal-behavior-trees/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unreal-blueprints` | `project-agents/unreal-blueprints/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unreal-cpp-gameplay` | `project-agents/unreal-cpp-gameplay/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unreal-enhanced-input` | `project-agents/unreal-enhanced-input/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### Game Architecture

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `bevy-ecs` | `project-agents/bevy-ecs/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `create-statusline` | `user-codex/.system/create-statusline/SKILL.md` | Hỗ trợ công cụ/Skill |
| `defold-core` | `project-agents/defold-core/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `ebitengine-game` | `project-agents/ebitengine-game/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `find-skills` | `user-agents/find-skills/SKILL.md` | Hỗ trợ công cụ/Skill |
| `game-dev-questline` | `project-agents/game-dev-questline/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-analytics-engineer` | `project-agents/gamedev-analytics-engineer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-android-engineer` | `project-agents/gamedev-android-engineer/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `gamedev-anti-cheat-security` | `project-agents/gamedev-anti-cheat-security/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-backend-engineer` | `project-agents/gamedev-backend-engineer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-coordinator` | `project-agents/gamedev-coordinator/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-desktop-engineer` | `project-agents/gamedev-desktop-engineer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-engine-architect` | `project-agents/gamedev-engine-architect/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-godot-engineer` | `project-agents/gamedev-godot-engineer/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `gamedev-infrastructure-engineer` | `project-agents/gamedev-infrastructure-engineer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-ios-engineer` | `project-agents/gamedev-ios-engineer/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `gamedev-live-serving` | `project-agents/gamedev-live-serving/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-llm-features-engineer` | `project-agents/gamedev-llm-features-engineer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-metal-graphics-engineer` | `project-agents/gamedev-metal-graphics-engineer/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `gamedev-netcode-engineer` | `project-agents/gamedev-netcode-engineer/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-platform-server-architect` | `project-agents/gamedev-platform-server-architect/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-react-native-engineer` | `project-agents/gamedev-react-native-engineer/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `gamedev-unity-engineer` | `project-agents/gamedev-unity-engineer/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `godot-3d-essentials` | `project-agents/godot-3d-essentials/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `godot-csharp` | `project-agents/godot-csharp/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `godot-gdscript` | `project-agents/godot-gdscript/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `godot-multiplayer` | `project-agents/godot-multiplayer/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `godot-nodes-scenes` | `project-agents/godot-nodes-scenes/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `godot-resources` | `project-agents/godot-resources/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `love2d-core` | `project-agents/love2d-core/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `openai-docs` | `user-codex/.system/openai-docs/SKILL.md` | Hỗ trợ công cụ/Skill |
| `phaser-core` | `project-agents/phaser-core/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `pixijs-rendering` | `project-agents/pixijs-rendering/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `pygame-core` | `project-agents/pygame-core/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `roblox-datastores` | `project-agents/roblox-datastores/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `router` | `project-agents/router/SKILL.md` | Dùng khi đúng chuyên môn |
| `save-systems` | `project-agents/save-systems/SKILL.md` | Dùng khi đúng chuyên môn |
| `skill-creator` | `user-codex/.system/skill-creator/SKILL.md` | Hỗ trợ công cụ/Skill |
| `skill-installer` | `user-codex/.system/skill-installer/SKILL.md` | Hỗ trợ công cụ/Skill |
| `threejs-scene-setup` | `project-agents/threejs-scene-setup/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unity-scriptableobjects` | `project-agents/unity-scriptableobjects/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### Pixel Art

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `create-game-assets` | `project-agents/create-game-assets/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-ai-asset-pipeline` | `project-agents/gamedev-ai-asset-pipeline/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-technical-artist` | `project-agents/gamedev-technical-artist/SKILL.md` | Dùng khi đúng chuyên môn |
| `godot-shaders` | `project-agents/godot-shaders/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `imagegen` | `user-codex/.system/imagegen/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `shader-programming` | `project-agents/shader-programming/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `threejs-materials-lighting` | `project-agents/threejs-materials-lighting/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unity-tilemap-2d` | `project-agents/unity-tilemap-2d/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unreal-niagara` | `project-agents/unreal-niagara/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### Animation

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `create-game-assets` | `project-agents/create-game-assets/SKILL.md` | Dùng khi đúng chuyên môn |
| `game-feel` | `project-agents/game-feel/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-game-feel-designer` | `project-agents/gamedev-game-feel-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `godot-animation` | `project-agents/godot-animation/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `threejs-gltf-loading` | `project-agents/threejs-gltf-loading/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unity-animation` | `project-agents/unity-animation/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### UI/UX

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `game-ui-ux` | `project-agents/game-ui-ux/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-accessibility-specialist` | `project-agents/gamedev-accessibility-specialist/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-hud-engineer` | `project-agents/gamedev-hud-engineer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-localization-specialist` | `project-agents/gamedev-localization-specialist/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-ui-designer` | `project-agents/gamedev-ui-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-ux-designer` | `project-agents/gamedev-ux-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `godot-ui-control` | `project-agents/godot-ui-control/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `roblox-ui` | `project-agents/roblox-ui/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### Level Design

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `gamedev-campaign-designer` | `project-agents/gamedev-campaign-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-level-layout-designer` | `project-agents/gamedev-level-layout-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `godot-tilemap` | `project-agents/godot-tilemap/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `level-design` | `project-agents/level-design/SKILL.md` | Dùng khi đúng chuyên môn |
| `procedural-gen` | `project-agents/procedural-gen/SKILL.md` | Dùng khi đúng chuyên môn |
| `unity-tilemap-2d` | `project-agents/unity-tilemap-2d/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### Audio

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `audio-design` | `project-agents/audio-design/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-audio-designer` | `project-agents/gamedev-audio-designer/SKILL.md` | Dùng khi đúng chuyên môn |
| `godot-audio` | `project-agents/godot-audio/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### Performance

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `game-optimize` | `project-agents/game-optimize/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-optimization-compatibility` | `project-agents/gamedev-optimization-compatibility/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-technical-artist` | `project-agents/gamedev-technical-artist/SKILL.md` | Dùng khi đúng chuyên môn |
| `performance-optimization` | `project-agents/performance-optimization/SKILL.md` | Dùng khi đúng chuyên môn |
| `unity-build-size` | `project-agents/unity-build-size/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### Testing

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `game-test` | `project-agents/game-test/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-assessment-manager` | `project-agents/gamedev-assessment-manager/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-qa-verifier` | `project-agents/gamedev-qa-verifier/SKILL.md` | Dùng khi đúng chuyên môn |
| `godot-gdscript-headless-testing` | `project-agents/godot-gdscript-headless-testing/SKILL.md` | Engine/nền tảng khác — không tự chọn |

### Debugging

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `game-debug` | `project-agents/game-debug/SKILL.md` | Dùng khi đúng chuyên môn |
| `game-review` | `project-agents/game-review/SKILL.md` | Dùng khi đúng chuyên môn |
| `gamedev-reviewer` | `project-agents/gamedev-reviewer/SKILL.md` | Dùng khi đúng chuyên môn |
| `review-agent` | `user-codex/.system/review-agent/SKILL.md` | Hỗ trợ công cụ/Skill |

### GitHub

| Skill | Vị trí `SKILL.md` | Áp dụng |
| --- | --- | --- |
| `gamedev-agentic-production` | `project-agents/gamedev-agentic-production/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `gamedev-delivery-release` | `project-agents/gamedev-delivery-release/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `godot-export` | `project-agents/godot-export/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `itch-publish` | `project-agents/itch-publish/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `roblox-studio-workflow` | `project-agents/roblox-studio-workflow/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `steam-publish` | `project-agents/steam-publish/SKILL.md` | Chỉ khi nhiệm vụ yêu cầu |
| `unity-build-pipeline` | `project-agents/unity-build-pipeline/SKILL.md` | Engine/nền tảng khác — không tự chọn |
| `unreal-packaging` | `project-agents/unreal-packaging/SKILL.md` | Engine/nền tảng khác — không tự chọn |

## Duy trì

Phân loại/rule nằm ở `tools/skill-routing.json`; discovery và đọc file nằm ở `tools/skill-router.cjs`. Sau khi thay thư viện, chạy `--check`/`--list`, đọc metadata và nội dung Skill mới trước khi bổ sung nhóm/rule rồi cập nhật danh mục. Trước khi chạy helper bên thứ ba, đọc mã, phụ thuộc và tác động; chỉ chạy khi cần và thuộc phạm vi nhiệm vụ.

Thư viện `.agents/` và `skills-lock.json` có sẵn nhưng chưa được Git theo dõi lúc bắt đầu; không đưa cả thư viện bên thứ ba vào commit thiết lập. Máy mới cần cài các Skill tương ứng để route/đọc thành công; Skill thiếu được báo rõ. Giữ HTML/Vanilla JavaScript/Canvas 2D/WebAudio. Quyền commit/push/merge theo `AGENTS.md`.
