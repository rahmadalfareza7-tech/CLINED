-- Exclusive personal avatar border (Crimson Aura MC) granted & equipped strictly for @lintengbantaibantai.
-- Hidden from public shop so only @lintengbantaibantai can use it.

ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_avatar_deco TEXT;

CREATE TABLE IF NOT EXISTS user_card_states (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  diamonds INTEGER NOT NULL DEFAULT 0 CHECK (diamonds >= 0),
  cards JSONB NOT NULL DEFAULT '[]'::jsonb,
  stars JSONB NOT NULL DEFAULT '{}'::jsonb,
  equipped_id TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE user_card_states ADD COLUMN IF NOT EXISTS owned_banners JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE user_card_states ADD COLUMN IF NOT EXISTS equipped_banner TEXT NOT NULL DEFAULT '';
ALTER TABLE user_card_states ADD COLUMN IF NOT EXISTS owned_decos JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE user_card_states ADD COLUMN IF NOT EXISTS equipped_deco TEXT NOT NULL DEFAULT '';
ALTER TABLE user_card_states ADD COLUMN IF NOT EXISTS free_banner_claimed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE user_card_states ADD COLUMN IF NOT EXISTS free_deco_claimed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE user_card_states ADD COLUMN IF NOT EXISTS cosmetic_tutorial_done BOOLEAN NOT NULL DEFAULT false;

-- 1. Equip avatar border directly on @lintengbantaibantai's user profile
UPDATE users
   SET chat_avatar_deco = 'crimson-aura-mc',
       updated_at = now()
 WHERE LOWER(username) = 'lintengbantaibantai';

-- 2. Grant ownership & equip in user_card_states (preserving existing owned decos)
INSERT INTO user_card_states (user_id, owned_decos, equipped_deco, updated_at)
SELECT id, '["crimson-aura-mc"]'::jsonb, 'crimson-aura-mc', now()
  FROM users
 WHERE LOWER(username) = 'lintengbantaibantai'
ON CONFLICT (user_id) DO UPDATE SET
  owned_decos = CASE
    WHEN COALESCE(user_card_states.owned_decos, '[]'::jsonb) @> '["crimson-aura-mc"]'::jsonb
      THEN user_card_states.owned_decos
    ELSE COALESCE(user_card_states.owned_decos, '[]'::jsonb) || '["crimson-aura-mc"]'::jsonb
  END,
  equipped_deco = 'crimson-aura-mc',
  updated_at = now();

-- 3. Keep delta-sync & full-sync KV stores aligned so existing/new devices don't revert it
INSERT INTO learning_state_entries (user_id, key, value, deleted, updated_at)
SELECT id, 'clined_equipped_deco_v1', 'crimson-aura-mc', false, now()
  FROM users
 WHERE LOWER(username) = 'lintengbantaibantai'
ON CONFLICT (user_id, key) DO UPDATE SET
  value = 'crimson-aura-mc',
  deleted = false,
  updated_at = now();

UPDATE learning_states ls
   SET state = jsonb_set(
         COALESCE(ls.state, '{}'::jsonb),
         '{clined_equipped_deco_v1}',
         jsonb_build_object(
           'value', 'crimson-aura-mc',
           'deleted', false,
           'updatedAt', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
         ),
         true
       ),
       updated_at = now()
  FROM users u
 WHERE ls.user_id = u.id
   AND LOWER(u.username) = 'lintengbantaibantai';
