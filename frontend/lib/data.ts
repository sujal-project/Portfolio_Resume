export interface Project {
  id: string;
  title: string;
  title_ja: string;
  period: string;
  summary: string;
  summary_ja: string;
  stack: string[];
  repo_url: string;
  highlights: string[];
  highlights_ja: string[];
}

export interface SkillGroup {
  category: string;
  category_ja: string;
  items: string[];
}

// Fallback content, used if NEXT_PUBLIC_API_URL is unset or the API is
// unreachable, so the site never shows an empty page. Keep this in sync
// with backend/internal/handlers/handlers.go.


export const fallbackProjects: Project[] = [

  {
  id: "Jarvis",
  title: "Jarvis — Voice-Controlled Personal AI Assistant",
  title_ja: "Jarvis AI — 音声制御パーソナルAIアシスタント",

  period: "2026 – Present",

  summary:
    "Engineered a self-hosted, voice-controlled AI personal assistant that combines speech recognition, speaker verification, LLM-powered intelligence and multi-device automation. Designed to understand natural-language commands, securely authenticate users and execute tasks across laptops, Android devices and connected services.",

  summary_ja:
    "音声認識、話者認証、LLMによる知的処理、マルチデバイス自動化を組み合わせたセルフホスト型AIアシスタント。自然言語コマンドを理解し、ユーザーを安全に認証して、ノートPC、Android端末、各種サービスでタスクを実行します。",

  stack: ["Python","PyTorch","Flask","Flask-SocketIO","Go","Gin","Groq API","GPT-OSS","SpeechBrain","ECAPA-TDNN","Faster-Whisper","Kokoro-82M","ChromaDB","PostgreSQL","React Native","Kotlin","Next.js","TypeScript","AWS","Docker"],

  repo_url: "https://github.com/sujal-project/Jarvis-project",
  demo_url: "your_demo_url",

  highlights: [
    "Engineered a hybrid AI command-processing engine supporting 317 voice-command intents, combining low-latency rule-based routing with Groq-powered LLM classification and multi-request execution.",

    "Implemented AI-powered voice authentication using SpeechBrain ECAPA-TDNN and PyTorch, integrating Faster-Whisper transcript verification, encrypted voiceprints and spoken challenge-response authentication to strengthen system security.",

    "Designed a distributed multi-device architecture connecting Python-based laptop agents, Android applications and a Flask-based AI brain server through real-time Socket.IO communication, with individual device pairing and revocation.",

    "Integrated multilingual speech recognition and generation pipelines using Faster-Whisper and Kokoro-82M, enabling natural voice interactions in English and Japanese, alongside ChromaDB-based long-term memory.",

    "Built an extensible AI automation ecosystem featuring reminders, email and calendar integrations, web search, document generation, device control and 186 automated tests covering routing, security and device management."
  ],

  highlights_ja: [
    "低遅延のルールベースルーティングとGroq APIを利用したLLM分類を組み合わせ、317種類の音声コマンドに対応するハイブリッドAI処理エンジンを開発。",

    "SpeechBrain ECAPA-TDNNとPyTorchによるAI音声認証を実装し、Faster-Whisperによる音声認識チェック、暗号化された音声特徴データ、音声チャレンジ認証を統合。",

    "Python製ノートPCエージェント、Androidアプリ、FlaskベースのAIサーバーをSocket.IOで接続する分散型マルチデバイスアーキテクチャを設計。",

    "Faster-WhisperとKokoro-82Mを統合し、英語と日本語の音声対話およびChromaDBによる長期メモリ機能を構築。",

    "リマインダー、メール、カレンダー、Web検索、文書生成、デバイス操作などのAI自動化機能を開発。コマンド処理、セキュリティ、デバイス管理を対象とする186件の自動テストを整備。"
  ],
},

  //   {
  //   id: "jarvis",
  //   title: "Jarvis — AI-Driven SaaS Hiring Platform",
  //   title_ja: "NexHireAI — AI駆動型SaaS採用プラットフォーム",
  //   period: "April 2026 – May 2026",
  //   summary:
  //     "Parses messy, unformatted resume PDFs to pull out structured skill data — turning a manual screening job that used to take days into something that runs in minutes.",
  //   summary_ja:
  //     "整形されていない履歴書PDFを解析し、構造化されたスキルデータを抽出。以前は数日かかっていた手作業の書類選考を数分で終わらせます。",
  //   stack: ["Python", "Flask", "SQL Server", "scikit-learn", "spaCy", "Pandas"],
  //   repo_url: "https://github.com/sujal-project/NexHireAI",
  //   highlights: [
  //     "Five layers — UI, Flask routes, the AI/matching engine, a pyodbc data-access layer, and SQL Server itself — so the resume-parsing logic isn't tangled up with the web code",
  //     "Matching logic built with scikit-learn and Pandas scores each candidate against a job posting on a 0-100% scale, improving match quality 35% over doing it manually",
  //     "Flask-Login accounts for recruiters and applicants, plus a Chart.js dashboard so recruiters see hiring metrics instead of digging through a spreadsheet",
  //   ],
  //   highlights_ja: [
  //     "UI・Flaskルーティング・AI/マッチングエンジン・pyodbcデータアクセス層・SQL Server本体の5層構成にし、履歴書解析ロジックとWebコードを分離",
  //     "scikit-learnとPandasによるマッチングロジックが候補者を求人に対し0〜100%でスコアリングし、手作業比でマッチ精度を35%向上",
  //     "採用担当者・応募者向けのFlask-Loginアカウントと、スプレッドシートを見なくて済むChart.js製採用指標ダッシュボード",
  //   ],
  // },


  {
    id: "nexhireai",
    title: "NexHireAI — AI-Driven SaaS Hiring Platform",
    title_ja: "NexHireAI — AI駆動型SaaS採用プラットフォーム",
    period: "April 2026 – May 2026",
    summary:
      "Parses messy, unformatted resume PDFs to pull out structured skill data — turning a manual screening job that used to take days into something that runs in minutes.",
    summary_ja:
      "整形されていない履歴書PDFを解析し、構造化されたスキルデータを抽出。以前は数日かかっていた手作業の書類選考を数分で終わらせます。",
    stack: ["Python", "Flask", "SQL Server", "scikit-learn", "spaCy", "Pandas"],
    repo_url: "https://github.com/sujal-project/NexHireAI",
    highlights: [
      "Five layers — UI, Flask routes, the AI/matching engine, a pyodbc data-access layer, and SQL Server itself — so the resume-parsing logic isn't tangled up with the web code",
      "Matching logic built with scikit-learn and Pandas scores each candidate against a job posting on a 0-100% scale, improving match quality 35% over doing it manually",
      "Flask-Login accounts for recruiters and applicants, plus a Chart.js dashboard so recruiters see hiring metrics instead of digging through a spreadsheet",
    ],
    highlights_ja: [
      "UI・Flaskルーティング・AI/マッチングエンジン・pyodbcデータアクセス層・SQL Server本体の5層構成にし、履歴書解析ロジックとWebコードを分離",
      "scikit-learnとPandasによるマッチングロジックが候補者を求人に対し0〜100%でスコアリングし、手作業比でマッチ精度を35%向上",
      "採用担当者・応募者向けのFlask-Loginアカウントと、スプレッドシートを見なくて済むChart.js製採用指標ダッシュボード",
    ],
  },
  {
    id: "srms",
    title: "Student Result Management System (SRMS)",
    title_ja: "学生成績管理システム（SRMS）",
    period: "September 2025 – December 2025",
    summary:
      "Replaced a paperwork-based grading process with a Spring Boot app, using Spring Data JPA/Hibernate instead of handwriting SQL for every CRUD operation.",
    summary_ja:
      "紙ベースの成績処理をSpring Bootアプリに置き換え、CRUD操作ごとにSQLを手書きする代わりにSpring Data JPA/Hibernateを使用。",
    stack: ["Java", "Spring Boot", "Thymeleaf", "MySQL", "Chart.js"],
    repo_url: "https://github.com/sujal-project/StudentResult-Management-System",
    highlights: [
      "Four layers — Thymeleaf/Bootstrap UI, Spring MVC controllers, JPA data access, MySQL — so UI work and database logic don't step on each other",
      "Grade-entry forms built with Thymeleaf, plus a Chart.js dashboard showing grade distribution live instead of admins pulling reports manually",
      "Fallback handling so the dashboard doesn't break on a completely empty or fresh database, preventing template errors on first-time setup",
    ],
    highlights_ja: [
      "Thymeleaf/Bootstrap UI・Spring MVCコントローラー・JPAデータアクセス・MySQLの4層構成にし、UI開発とDBロジックが干渉しない設計に",
      "Thymeleafで成績入力フォームを作成し、管理者が手動でレポートを出す代わりにChart.jsダッシュボードで成績分布をリアルタイム表示",
      "データが完全に空の初回セットアップ時でもダッシュボードがテンプレートエラーを起こさないようフォールバック処理を実装",
    ],
  },
  {
    id: "portfolio",
    title: "This Portfolio",
    title_ja: "このポートフォリオ",
    period: "September 2026",
    summary:
      "This site itself: a Next.js + Go REST API portfolio, containerized and running on free-tier infrastructure.",
    summary_ja: "本サイト自体：Next.jsとGo製REST APIによるポートフォリオ。Docker化し無料枠のインフラで稼働。",
    stack: ["TypeScript", "Next.js", "Tailwind CSS", "Go", "Gin", "PostgreSQL", "Docker","Vercel (frontend)","Render (backend)","neon (database)"],
    repo_url: "https://github.com/sujal-project/Portfolio_Resume.git",
    highlights: [
      "Next.js/TypeScript frontend with an English/Japanese language toggle",
      "Go + Gin REST API serving project and skill data, and storing contact messages in PostgreSQL",
      "Fully containerized with Docker Compose for local dev and free-tier deployment",
    ],
    highlights_ja: [
      "英語/日本語の切り替えに対応したNext.js/TypeScript製フロントエンド",
      "プロジェクト・スキル情報を返し、問い合わせをPostgreSQLに保存するGo+Gin製REST API",
      "Docker Composeで完全にコンテナ化し、ローカル開発と無料枠デプロイの両方に対応",
    ],
  },
];

export const fallbackSkills: SkillGroup[] = [
  {
    category: "Programming Languages",
    category_ja: "プログラミング言語",
    items: ["Python", "Java", "JavaScript", "TypeScript", "C / C++", "Go"],
  },
  {
    category: "Frameworks & Web",
    category_ja: "フレームワーク・Web",
    items: ["Flask", "Flask-Login", "FastAPI", "Spring Boot", "Bootstrap", "HTML5", "CSS3", "Chart.js", "Next.js", "Tailwind CSS", "Gin"],
  },
  {
    category: "Databases & Tools",
    category_ja: "データベース・ツール",
    items: ["Microsoft SQL Server", "MySQL", "SQLite3", "PostgreSQL", "Git", "GitHub", "Pyodbc"],
  },
  {
    category: "Cloud & DevOps",
    category_ja: "クラウド・DevOps",
    items: ["AWS (EC2/S3)", "Docker", "Redis", "CI/CD (GitHub Actions)"],
  },
  {
    category: "AI/ML & NLP",
    category_ja: "AI・機械学習・NLP",
    items: ["scikit-learn", "spaCy", "Pandas", "NumPy", "PyPDF2"],
  },
  {
    category: "Generative AI Tools",
    category_ja: "生成AIツール",
    items: ["Claude Code", "ChatGPT", "Gemini"],
  },
  {
    category: "Languages Spoken",
    category_ja: "話せる言語",
    items: ["English (Professional)", "Hindi (Native)", "Marathi (Native)"],
  },
];
