-- Facebook Marketing Agent: scheduled post tracking and logs.
-- Stores records of published or simulated Facebook posts to prevent duplicate
-- posting on the same slot (morning, noon, evening) of the day.
CREATE TABLE IF NOT EXISTS facebook_marketing_posts (
  id TEXT PRIMARY KEY,
  slot TEXT NOT NULL, -- 'morning' | 'noon' | 'evening'
  post_date TEXT NOT NULL, -- 'YYYY-MM-DD' in Asia/Jerusalem
  title TEXT NOT NULL,
  post_text TEXT NOT NULL,
  first_comment TEXT NOT NULL,
  article_url TEXT NOT NULL,
  service_url TEXT,
  image_style TEXT NOT NULL,
  fb_post_id TEXT,
  status TEXT NOT NULL, -- 'published' | 'simulated' | 'error'
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fb_posts_slot_date ON facebook_marketing_posts(post_date, slot);
