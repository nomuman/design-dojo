import type { SectionID } from "./answers";

type Topic = {
  name: string;
  decision: string;
  questions: Record<SectionID, string>;
};

const reservation: Topic = {
  name: "会議室の予約",
  decision: "同じ枠に2人が同時に申し込んだら？",
  questions: {
    folder: "予約の受付と空き判定はどこに置く？",
    tech: "二重予約を防ぐ技術を3つ比べ、どれを選びますか？",
    api: "予約が重なったら何を返しますか？",
    db: "10時〜11時の予約と10時半からの予約。重複を防ぐ制約は？",
  },
};

const topics: Record<string, Topic> = {
  "01-simple-reservation": reservation,
  "02-todo-app": {
    name: "タスクの共有と通知",
    decision: "期限が延びたら、送信待ちの通知はどうする？",
    questions: {
      folder: "タスクの更新と通知をどう分けますか？",
      tech: "定期実行とキューで再試行の仕方はどう変わりますか？",
      api: "閲覧者が期限を変えようとしたら何を返しますか？",
      db: "所有者、共有先の権限、通知履歴をどう結びますか？",
    },
  },
  "03-blog-cms": {
    name: "記事の編集と公開",
    decision: "審査中の記事を読者に見せずに確認するには？",
    questions: {
      folder: "読者の画面と編集画面で何を共通化しますか？",
      tech: "閲覧制限と転送量を考え、画像の保存先と送信方法をどう選びますか？",
      api: "承認前の公開をどこで拒否しますか？",
      db: "記事の状態、承認者、タグ、コメントの階層をどう表しますか？",
    },
  },
};

export function topic(slug: string, title: string) {
  return Object.hasOwn(topics, slug)
    ? topics[slug]
    : {
        name: title,
        decision: "どの要件が設計を左右しますか？",
        questions: {
          folder: "処理をどう分けますか？",
          tech: "他の候補を選ばなかった理由は？",
          api: "入力と成功・失敗時の応答は？",
          db: "データの関係と制約は？",
        },
      };
}
export const readingOrder = ["requirements", "architecture", "api-design", "er-diagram"];
export const readingTitles: Record<string, string> = {
  requirements: "要件",
  architecture: "構成と技術",
  "api-design": "API設計",
  "er-diagram": "DB設計・ER図",
};
