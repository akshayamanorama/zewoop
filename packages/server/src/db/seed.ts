import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';

const dbUrl = process.env.DATABASE_URL || 'postgresql://localhost:5432/weench';
const client = postgres(dbUrl);
const db = drizzle(client, { schema });

// Predefined UUIDs for demo users
const DEMO_USERS = [
  { id: 'a0000000-0000-0000-0000-000000000001', phone: '9876500001', name: 'Rahul', language: 'hi' },
  { id: 'a0000000-0000-0000-0000-000000000002', phone: '9876500002', name: 'Priya', language: 'ta' },
  { id: 'a0000000-0000-0000-0000-000000000003', phone: '9876500003', name: 'Arjun', language: 'te' },
  { id: 'a0000000-0000-0000-0000-000000000004', phone: '9876500004', name: 'Sneha', language: 'kn' },
  { id: 'a0000000-0000-0000-0000-000000000005', phone: '9876500005', name: 'Amit', language: 'mr' },
] as const;

// Map old uid format to new UUID
const UID_MAP: Record<string, string> = {
  d1: DEMO_USERS[0].id,
  d2: DEMO_USERS[1].id,
  d3: DEMO_USERS[2].id,
  d4: DEMO_USERS[3].id,
  d5: DEMO_USERS[4].id,
};

const SAMPLE_POSTS = [
  { uid: 'd1', type: 'image', text: 'Morning workspace vibes \u2615', imageUrl: 'https://picsum.photos/seed/weench1/400/400', likeCount: 24, commentCount: 5, hoursAgo: 0.33 },
  { uid: 'd2', type: 'image', text: 'Chennai sunsets hit different \uD83C\uDF05', imageUrl: 'https://picsum.photos/seed/weench2/400/400', likeCount: 42, commentCount: 8, hoursAgo: 1 },
  { uid: 'd4', type: 'text', text: 'Just discovered you can tap "original" on any message to see what someone actually typed. Mind blown! \uD83E\uDD2F', imageUrl: null, likeCount: 18, commentCount: 3, hoursAgo: 2 },
  { uid: 'd3', type: 'image', text: 'Building the future of multilingual chat \uD83D\uDE80', imageUrl: 'https://picsum.photos/seed/weench3/400/400', likeCount: 31, commentCount: 12, hoursAgo: 4 },
  { uid: 'd5', type: 'text', text: 'Marathi to English translation is so smooth on Weench. Finally no more awkward Google Translate screenshots \uD83D\uDE02', imageUrl: null, likeCount: 56, commentCount: 15, hoursAgo: 8 },
  { uid: 'd1', type: 'video', text: 'Quick tutorial: Setting up Weench \uD83C\uDFA5', imageUrl: 'https://picsum.photos/seed/weenchv1/400/400', likeCount: 89, commentCount: 23, hoursAgo: 10 },
  { uid: 'd2', type: 'image', text: '1000 translations milestone! \uD83C\uDF89', imageUrl: 'https://picsum.photos/seed/weench4/400/400', likeCount: 112, commentCount: 34, hoursAgo: 12 },
  { uid: 'd3', type: 'video', text: 'Live: Telugu to English in real-time \u26A1', imageUrl: 'https://picsum.photos/seed/weenchv2/400/400', likeCount: 67, commentCount: 19, hoursAgo: 14 },
  { uid: 'd4', type: 'text', text: 'The beauty of language is that every translation carries a piece of the original soul. Love how Weench preserves that \u2764\uFE0F', imageUrl: null, likeCount: 45, commentCount: 7, hoursAgo: 16 },
  { uid: 'd1', type: 'image', text: 'Team meetup was amazing \uD83E\uDD1D', imageUrl: 'https://picsum.photos/seed/weench5/400/400', likeCount: 76, commentCount: 11, hoursAgo: 18 },
  { uid: 'd4', type: 'image', text: 'Coding session with chai \u2615', imageUrl: 'https://picsum.photos/seed/weench6/400/400', likeCount: 38, commentCount: 6, hoursAgo: 20 },
  { uid: 'd5', type: 'video', text: 'How Weench handles 6 languages \uD83C\uDF0D', imageUrl: 'https://picsum.photos/seed/weenchv3/400/400', likeCount: 94, commentCount: 27, hoursAgo: 22 },
  { uid: 'd2', type: 'image', text: 'Friday evening inspiration \u2728', imageUrl: 'https://picsum.photos/seed/weench7/400/400', likeCount: 53, commentCount: 9, hoursAgo: 24 },
  { uid: 'd3', type: 'video', text: 'Behind the scenes: Translation engine \uD83D\uDD27', imageUrl: 'https://picsum.photos/seed/weenchv4/400/400', likeCount: 41, commentCount: 14, hoursAgo: 26 },
  { uid: 'd1', type: 'image', text: 'Weekend project showcase \uD83C\uDFA8', imageUrl: 'https://picsum.photos/seed/weench8/400/400', likeCount: 65, commentCount: 18, hoursAgo: 28 },
  { uid: 'd5', type: 'text', text: 'Pro tip: Set your preferred language in Profile settings and all incoming messages auto-translate. Game changer! \uD83D\uDCA1', imageUrl: null, likeCount: 72, commentCount: 21, hoursAgo: 30 },
  { uid: 'd4', type: 'video', text: 'Weench vs Google Translate comparison \uD83E\uDD14', imageUrl: 'https://picsum.photos/seed/weenchv5/400/400', likeCount: 156, commentCount: 43, hoursAgo: 32 },
  { uid: 'd2', type: 'image', text: 'Design process for Weench 2.0 \uD83C\uDFA8', imageUrl: 'https://picsum.photos/seed/weench9/400/400', likeCount: 88, commentCount: 16, hoursAgo: 34 },
];

const SAMPLE_STORIES = [
  { uid: 'd1', text: 'Good morning everyone! \u2600\uFE0F', bgGradient: 'linear-gradient(135deg,#007AFF,#5856D6)', hoursAgo: 1 },
  { uid: 'd2', text: 'Just had amazing dosa! \uD83C\uDF5D', bgGradient: 'linear-gradient(135deg,#FF3B30,#FF9500)', hoursAgo: 2 },
  { uid: 'd4', text: 'Beautiful sunset today \uD83C\uDF05', bgGradient: 'linear-gradient(135deg,#34C759,#007AFF)', hoursAgo: 0.5 },
  { uid: 'd4', text: 'Loving this weather!', bgGradient: 'linear-gradient(135deg,#AF52DE,#FF2D55)', hoursAgo: 0.25 },
];

async function seed() {
  console.log('Seeding database...');

  // Clear existing data (in reverse FK order)
  await db.delete(schema.translationCache);
  await db.delete(schema.stories);
  await db.delete(schema.comments);
  await db.delete(schema.likes);
  await db.delete(schema.posts);
  await db.delete(schema.messages);
  await db.delete(schema.conversationMembers);
  await db.delete(schema.conversations);
  await db.delete(schema.users);

  // Insert demo users
  for (const u of DEMO_USERS) {
    await db.insert(schema.users).values({
      id: u.id,
      phone: u.phone,
      name: u.name,
      language: u.language,
      isOnline: false,
    });
    console.log(`  Created user: ${u.name} (${u.language})`);
  }

  // Insert posts
  const now = Date.now();
  for (const p of SAMPLE_POSTS) {
    await db.insert(schema.posts).values({
      userId: UID_MAP[p.uid],
      type: p.type,
      text: p.text,
      imageUrl: p.imageUrl,
      likeCount: p.likeCount,
      commentCount: p.commentCount,
      createdAt: new Date(now - p.hoursAgo * 3600000),
    });
  }
  console.log(`  Created ${SAMPLE_POSTS.length} posts`);

  // Insert stories
  for (const s of SAMPLE_STORIES) {
    const createdAt = new Date(now - s.hoursAgo * 3600000);
    const expiresAt = new Date(createdAt.getTime() + 24 * 3600000);
    await db.insert(schema.stories).values({
      userId: UID_MAP[s.uid],
      text: s.text,
      bgGradient: s.bgGradient,
      createdAt,
      expiresAt,
    });
  }
  console.log(`  Created ${SAMPLE_STORIES.length} stories`);

  console.log('Seed complete!');
  await client.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
