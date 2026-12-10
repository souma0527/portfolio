/* =========================================================
   コードの見どころ（作品の詳細画面に表示）
   キー = works.js の title と同じ文字列。
   各項目: title（見出し） / file（元のファイル） / note（ひとこと解説） / src（コード）
   src は実際のソースからの抜粋です。行を省略した所は「// ...」と書いています。
   ========================================================= */

window.WORK_CODE = {
  "ORBIT//BREAK": [
    {
      title: "弾の状態ごとに当たり判定を切り替える",
      file: "OrbitBreak/src/Projectile.cpp",
      note: "1つの弾クラスが「敵弾 → 吸収中 → 周回 → 自弾」と状態を変えます。状態ごとに当たり判定のレイヤーと相手（マスク）を設定し直すことで、吸収中の弾がプレイヤーに当たる・同じフレームで二重に判定される、といった不具合を構造的に防いでいます。",
      src: String.raw`
    Engine::Collider& collider = AddSphereCollider(radius_, Layers::EnemyBullet);
    switch (state_) {
    case BulletState::Enemy:
        collider.mask = Engine::LayerBit(Layers::Player)
            | Engine::LayerBit(Layers::Terrain)
            | Engine::LayerBit(Layers::Environment)
            | Engine::LayerBit(Layers::GravityField)
            | Engine::LayerBit(Layers::OrbitBullet);
        break;
    case BulletState::PlayerShot:
        collider.layer = Layers::PlayerBullet;
        collider.mask = Engine::LayerBit(Layers::Enemy)
            | Engine::LayerBit(Layers::Terrain)
            | Engine::LayerBit(Layers::Environment);
        break;
    case BulletState::Captured:
    case BulletState::Dead:
        // 飛行中以外の状態は表示するが、敵弾との接触には参加しない。
        collider.layer = Layers::CapturedBullet;
        collider.mask = 0;
        collider.enabled = false;
        velocity_ = {};
        break;
    case BulletState::Orbit:
        collider.layer = Layers::OrbitBullet;
        collider.mask = 0;
        collider.enabled = false;
        velocity_ = {};
        break;
    }`
    }
  ],

  "魔導工房（制作中）": [
    {
      title: "魔法陣の「循環」を見つけて発動させない",
      file: "Samples/Survival/Magic.h（Compile）",
      note: "プレイヤーが組んだ魔法陣をコンパイルするときの検証の一部です。文字のつながりをグラフとして深さ優先でたどり、線が輪になっている（魔力が回り続ける）構造を見つけたら、理由を表示して発動させません。",
      src: String.raw`
    // 循環（魔力がぐるぐる回る構造）は危険なので、発動させない。
    std::vector<int> state(work.size(), 0);
    bool cyclic = false;
    const auto visit = [&](auto&& self, int index) -> void {
        if (state[static_cast<std::size_t>(index)] == 2 || cyclic) return;
        if (state[static_cast<std::size_t>(index)] == 1) {
            cyclic = true;
            return;
        }
        state[static_cast<std::size_t>(index)] = 1;
        const Work& item = work[static_cast<std::size_t>(index)];
        for (const auto& slot : item.inputs)
            for (const int from : slot) self(self, from);
        for (const int from : item.modifiers) self(self, from);
        state[static_cast<std::size_t>(index)] = 2;
    };
    for (int index = 0; index < static_cast<int>(work.size()); ++index) visit(visit, index);
    if (cyclic) {
        error(0, "線が輪になっている（魔力が回り続ける危険な構造）");
        return spell;
    }`
    }
  ],

  "DollyFrame（ドーリーフレーム）": [
    {
      title: "マップエディター：マウス位置のタイルを塗る",
      file: "scenes/game/game_scene_map_editor_domain.cpp",
      note: "画面上のマウス座標を、カメラ位置と表示倍率からワールド座標 → タイルの列・行に変換して塗ります。ImGui のパネル上を操作しているときは塗らないようにして、デバッグ UI とエディターを同時に使えるようにしています。",
      src: String.raw`
void GameScene::ApplyMapEditorMousePaint(float tileSize)
{
    if (ImGuiLayer_WantsCaptureMouse())
    {
        return;
    }

    const int mouseX = Input_GetMouseX();
    const int mouseY = Input_GetMouseY();
    const float viewScale = GetViewScale();
    if (viewScale <= 0.0f)
    {
        return;
    }
    const float worldX = m_flow.cameraX + (static_cast<float>(mouseX) - GetViewOriginX()) / viewScale;
    const float worldY = m_flow.cameraY + (static_cast<float>(mouseY) - GetViewOriginY()) / viewScale;
    const int column = static_cast<int>(std::floor(worldX / tileSize));
    const int row = static_cast<int>(std::floor(worldY / tileSize));
    const bool insideMap = column >= 0 && row >= 0 && column < m_tileMap.GetWidth() && row < m_tileMap.GetHeight();
    if (!insideMap)
    {
        return;
    }

    const int mouseButtons = GetMouseInput();
    if ((mouseButtons & MOUSE_INPUT_LEFT) != 0)
    {
        if (m_mapEditor.brushTarget == GameSceneMapEditorState::BrushTarget::Tile)
        {
            m_tileMap.SetTile(column, row, m_mapEditor.selectedTileValue);
        }
        else
        {
            // ...（マーカーモードの処理は省略）
        }
    }
    // ...（以下省略）`
    }
  ],

  "ゲーム数学パーティクルエンジン": [
    {
      title: "力場（フォースフィールド）の計算",
      file: "src/ForceField.h",
      note: "粒子の位置から、力場の中心までの方向と距離を求め、種類ごとに力を返します。渦は上方向との外積で接線方向を作り、引力・斥力・爆発は距離による減衰（falloff）を掛けています。",
      src: String.raw`
    Vec3 Sample(Vec3 target, float time) const
    {
        const Vec3 toTarget = target - position;
        const float distance = Length(toTarget);
        const Vec3 radial = distance > 0.0001f ? toTarget / distance : Vec3{1.0f, 0.0f, 0.0f};
        const float falloff = radius > 0.0001f ? Saturate(1.0f - distance / radius) : 1.0f;

        switch (type) {
        case ForceFieldType::Gravity:
            return {0.0f, -strength, 0.0f};
        case ForceFieldType::Wind:
            return Normalize(direction) * strength;
        case ForceFieldType::Vortex:
            return Normalize(Cross({0.0f, 1.0f, 0.0f}, radial)) * strength * falloff;
        case ForceFieldType::Attractor:
            return -radial * strength * falloff;
        case ForceFieldType::Repulsor:
            return radial * strength * falloff;
        case ForceFieldType::Explosion:
            return radial * strength * falloff * falloff;
        case ForceFieldType::Noise:
            return FromYawPitch(std::sin(target.x * 0.02f + time) * Pi, std::cos(target.z * 0.02f + time) * 0.6f) * strength * falloff;
        }
        return {};
    }`
    }
  ],

  "テトリス（CPU 対戦）": [
    {
      title: "CPU：置いた後の盤面を点数で評価する",
      file: "title.cpp（EvaluatePlacement）",
      note: "ミノを仮に置いてライン消去まで行った盤面について、各列の高さ・穴の数・凸凹を数え、重み付きの合計点を出します。CPU はすべての向きと位置でこの点数を比べ、一番高い置き方を選びます。",
      src: String.raw`
    int heightsW[128];
    int aggregateH = 0, maxH = 0;
    for (int x = 0; x < TBOARD_W; ++x) {
        int h = 0;
        for (int y = 0; y < TBOARD_H; ++y) { if (tmp[Idx(x, y)] != 0) { h = TBOARD_H - y; break; } }
        heightsW[x] = h; aggregateH += h; maxH = std::max(maxH, h);
    }
    int holes = 0;
    for (int x = 0; x < TBOARD_W; ++x) {
        bool seen = false;
        for (int y = 0; y < TBOARD_H; ++y) {
            int v = tmp[Idx(x, y)];
            if (!seen && v != 0) seen = true;
            else if (seen && v == 0) ++holes;
        }
    }
    int bump = 0;
    for (int x = 0; x < TBOARD_W - 1; ++x) bump += std::abs(heightsW[x] - heightsW[x + 1]);

    const double W_LINE = +8.0;
    const double W_HOLE = -7.0;
    const double W_AGGR = -0.50;
    const double W_BUMP = -0.35;
    const double W_MAXH = -0.75;

    double score = W_LINE * cleared + W_HOLE * holes + W_AGGR * aggregateH + W_BUMP * bump + W_MAXH * maxH;
    return { score, cleared };`
    }
  ],

  "シャドウボリューム（ステンシルシャドウ）": [
    {
      title: "影の輪郭（シルエット）だけを取り出す",
      file: "ShadowVolume.cpp（Build）",
      note: "光源と逆を向いた面の辺をリストに入れ、2つの面で共有されている辺（＝ボリュームの内側）は取り除きます。最後に残った辺が輪郭になり、これを光源と逆方向へ引き伸ばして影の立体を作ります。",
      src: String.raw`
    for (int f = 0; f < faceCount; f++)
    {
        int v[3] = { indices[f * 3 + 0], indices[f * 3 + 1], indices[f * 3 + 2] };
        XMVECTOR p0 = world[v[0]];
        XMVECTOR p1 = world[v[1]];
        XMVECTOR p2 = world[v[2]];

        // ① 面（三角形）の法線ベクトルを求める
        //    （時計回りが表なので、この外積は面の外側を向く）
        XMVECTOR normal = XMVector3Cross(p1 - p0, p2 - p0);

        // ② 面から光源へのベクトルとの内積が 0以下（垂直か逆向き）なら
        //    三角形の３辺をエッジリストに追加する
        XMVECTOR center = (p0 + p1 + p2) / 3.0f;
        XMVECTOR toLight = light - center;
        if (XMVectorGetX(XMVector3Dot(normal, toLight)) > 0.0f)
        {
            continue; // 光が当たっている面は対象外
        }
        darkFaces.push_back(f);

        for (int e = 0; e < 3; e++)
        {
            int a = v[e];
            int b = v[(e + 1) % 3];
            std::pair<int, int> key(std::min(a, b), std::max(a, b));

            // ③ 同じ辺が既に登録されていれば削除（面どうしで共有＝ボリュームの内側）
            //    無ければ追加
            auto it = edgeList.find(key);
            if (it != edgeList.end())
            {
                edgeList.erase(it);
            }
            else
            {
                edgeList[key] = std::make_pair(a, b);
            }
        }
    }`
    }
  ]
};
