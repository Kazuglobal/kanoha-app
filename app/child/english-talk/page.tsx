import Link from "next/link";
import { ChildHeader } from "@/components/child/ChildHeader";
import { SceneListFriendship } from "@/components/child/englishTalk/FriendshipMeter";
import { SceneProgressBadge } from "@/components/child/englishTalk/SceneProgressBadge";
import styles from "@/components/kanoha.module.css";
import talkStyles from "@/components/child/englishTalk/sceneList.module.css";
import { TALK_CHAPTERS } from "@/lib/curriculum/englishTalkScenes";
import { getDb } from "@/lib/db";
import { loadTalkProgress, type SceneClear } from "@/lib/englishTalk/serverProgress";
import { resolveOwnedChildId } from "./ownedChild";
import { loadTalkSettings } from "./talkSettings";

/** えいごで おはなし: シーンをえらぶ画面。 */
export default async function EnglishTalkListPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const childId = await resolveOwnedChildId((await searchParams).childId);
  const query = childId ? `?childId=${childId}` : "";
  // ログイン中の子は、サーバーに残した★(どの端末でも同じ)。デモは端末の記録だけ。
  const [progress, settings] = await Promise.all([
    childId ? loadTalkProgress(getDb(), childId) : Promise.resolve<Record<string, SceneClear>>({}),
    childId ? loadTalkSettings(childId) : undefined,
  ]);

  return (
    <div className={`${styles.childShell} ${styles.appScreen} ${styles.talkScreen}`}>
      <ChildHeader childId={childId} />
      <header className={talkStyles.listHeader}>
        <h1>えいごで おはなし</h1>
        <p>こえや ボタンで こたえよう。ハートで みんなが そだつよ！</p>
        <SceneListFriendship key={childId ?? "demo"} childId={childId} enableAudio={settings?.enableAudio !== false} />
        <nav className={talkStyles.chapterLinks} aria-label="ばめんを さがす">
          {TALK_CHAPTERS.map(({ title, scenes }) => (
            <a key={title} href={`#chapter-${scenes[0].id}`}>{title}</a>
          ))}
        </nav>
      </header>
      <main className={talkStyles.chapters}>
        {TALK_CHAPTERS.map(({ title, scenes }) => (
          <section key={title} id={`chapter-${scenes[0].id}`} className={talkStyles.chapter}>
            <h2>{title}</h2>
            <div className={talkStyles.sceneList}>
              {scenes.map((scene) => (
                <Link key={scene.id} href={`/child/english-talk/${scene.id}${query}`} className={talkStyles.sceneCard}>
                  <span className={talkStyles.sceneThumb}
                    style={{ backgroundImage: `url(/scenes/english-talk/${scene.id}.webp), url(${scene.background})` }}>
                    <SceneProgressBadge sceneId={scene.id} childId={childId} serverStars={progress[scene.id]?.bestStars} />
                  </span>
                  <span className={talkStyles.sceneCardBody}>
                    <strong>{scene.title}</strong>
                    <small lang="en">{scene.titleEn}</small>
                    <span>{scene.description}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
