// 授業モードの結果を受け取る Apps Script のURLを "" の中に貼りつけます（gas/Code.gs を使います）。空のままなら、結果は送られません。
window.KB_ENDPOINT = "https://script.google.com/macros/s/AKfycbyYp91Oop7G0Dv3RvupAzkj40axBNNdMnAYuHMFGjZklb4Tf1NGFTEbGPM7LeUdIjur_Q/exec";

// ゲームのアナリティクス（遊ばれた日時・回数・内容）の受け取り口のURL。game-analytics リポジトリの gas/Code.gs を使います。空のままなら送りません。
window.STATS_API = "https://script.google.com/macros/s/AKfycbzTm3Qz2Rmq1CKkOWjUxk4EsWxUGatxOc5jJ9ZgWbSmL6kAjVzyFDY5ywJpuLIMMOlbaw/exec";

// 児童の学年（1〜6）。トップ画面に「5年生」のように出します。空なら出しません。
window.AF_GRADE = "5";
