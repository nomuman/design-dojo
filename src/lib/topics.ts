import type { SectionID } from "./answers";

type Topic = {
  name: string;
  decision: string;
  questions: Record<SectionID, string>;
};

const reservation: Topic = {
  name: "会議室の予約",
  decision: "同じ部屋、同じ時間に2人が同時に申し込んだら？",
  questions: {
    folder: "予約を受ける処理と、空き時間を判定する処理をどこに置きますか？",
    tech: "予約が重なるのを防ぐために、どの技術を選びますか？ 他の候補と比べてください。",
    api: "同じ部屋に予約が重なったとき、申し込んだ人にどんな応答を返しますか？",
    db: "10時から11時までの予約がある部屋に、10時半からの予約を入れないために、どんな制約を使いますか？",
  },
};

const topics: Record<string, Topic> = {
  "01-simple-reservation": reservation,
  "02-todo-app": {
    name: "タスクの共有と通知",
    decision: "締切直前に期限が変わった。古い予定のまま通知しないためには？",
    questions: {
      folder: "タスクを更新する処理と、あとで通知する処理をどう分けますか？",
      tech: "定期実行とジョブキューで失敗時のやり直し方はどう変わりますか？",
      api: "閲覧だけを許された人が期限を変えようとしたら、どう返しますか？",
      db: "タスクの所有者、共有先の権限、すでに送った通知をどう結びつけますか？",
    },
  },
  "03-blog-cms": {
    name: "記事の編集と公開",
    decision: "承認前の記事を検索結果に出さず、編集者にはプレビューを見せるには？",
    questions: {
      folder: "読者向けのページと編集画面で、どこを共通化し、どこを分けますか？",
      tech: "未公開画像の閲覧制限と転送量を考えると、保存先とアップロード方法をどう選びますか？",
      api: "編集者が管理者の承認を待たずに公開を試みたとき、どこで拒否しますか？",
      db: "記事の状態、承認者、タグ、コメントの親子関係をどう表しますか？",
    },
  },
};

export function topic(slug: string, title: string) {
  return Object.hasOwn(topics, slug)
    ? topics[slug]
    : {
        name: title,
        decision: "要件から設計の判断を一つ選び、その理由を考えます。",
        questions: {
          folder: "責務と配置を決めます。",
          tech: "採用した技術と代案を比べます。",
          api: "入力と応答、失敗時の挙動を書きます。",
          db: "データの関係と制約を決めます。",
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
