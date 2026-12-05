// sans-online-extension.js
class SansOnlineExtension {
  constructor(runtime) {
    this.runtime = runtime;
    this.firebaseApp = null;
    this.database = null;
    this.uid = null;
    this.roomRef = null;
  }

  getInfo() {
    return {
      id: 'sansOnline',
      name: 'Sans Online',
      blocks: [
        {
          opcode: 'initialize',
          blockType: 'command',
          text: 'Firebaseを初期化する'
        },
        {
          opcode: 'sendPosition',
          blockType: 'command',
          text: '座標を送信する スプライト:[SPRITE]'
        },
        {
          opcode: 'getGhostX',
          blockType: 'reporter',
          text: '[INDEX]番目のゴーストのX座標'
        },
        {
          opcode: 'getGhostY',
          blockType: 'reporter',
          text: '[INDEX]番目のゴーストのY座標'
        },
        {
          opcode: 'getGhostCount',
          blockType: 'reporter',
          text: 'ゴーストの数'
        },
        {
          opcode: 'setActionDone',
          blockType: 'command',
          text: '行動完了にする'
        },
        {
          opcode: 'getAllReady',
          blockType: 'reporter',
          text: '全員行動完了した'
        },
        {
          opcode: 'getCurrentTurn',
          blockType: 'reporter',
          text: '現在のターン'
        }
      ]
    };
  }

  async initialize() {
    // Firebase SDKの動的読み込み
    if (!window.firebase) {
      await this.loadScript('https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js');
      await this.loadScript('https://www.gstatic.com/firebasejs/9.23.0/firebase-database-compat.js');
      await this.loadScript('https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js');
    }

    const firebaseConfig = {
      apiKey: "AIzaSyDylo6J3egWoFVraHOWRFLzFHfJhQIK0mo",
      authDomain: "sansonline-7ddfd.firebaseapp.com",
      databaseURL: "https://sansonline-7ddfd-default-rtdb.asia-southeast1.firebasedatabase.app",
      projectId: "sansonline-7ddfd",
      storageBucket: "sansonline-7ddfd.firebasestorage.app",
      messagingSenderId: "32414257445",
      appId: "1:32414257445:web:0acd81ddc61bc8f1f50acc"
    };

    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    this.database = firebase.database();

    // 匿名認証
    await firebase.auth().signInAnonymously();
    this.uid = firebase.auth().currentUser.uid;
    this.roomRef = this.database.ref('rooms/main');

    // プレイヤー登録
    await this.roomRef.child('players/' + this.uid).set({
      name: 'Player_' + this.uid.substring(0, 4),
      soulX: 320,
      soulY: 376,
      hp: 92,
      actionDone: false,
      lastSeen: Date.now()
    });

    // lastSeenの定期更新（5秒ごと）
    setInterval(() => {
      this.roomRef.child('players/' + this.uid + '/lastSeen').set(Date.now());
    }, 5000);

    // キック処理（10秒ごとにチェック）
    setInterval(() => {
      this.roomRef.child('players').once('value', (snapshot) => {
        const now = Date.now();
        snapshot.forEach((child) => {
          if (child.val().lastSeen && now - child.val().lastSeen > 20000) {
            child.ref.remove();
          }
        });
      });
    }, 10000);
  }

  loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  sendPosition(args) {
    // args[0]はスプライト名（Scratchのブロックから渡す）
    const spriteName = args[0];
    const target = this.runtime.getSpriteTargetByName(spriteName);
    if (target && this.roomRef) {
      this.roomRef.child('players/' + this.uid).update({
        soulX: target.x,
        soulY: target.y
      });
    }
  }

  getGhostX(args) {
    // ゴースト座標は別途受信してキャッシュした配列から返す
    return this.ghostPositions && this.ghostPositions[args[0]] ? this.ghostPositions[args[0]].x : 0;
  }

  getGhostY(args) {
    return this.ghostPositions && this.ghostPositions[args[0]] ? this.ghostPositions[args[0]].y : 0;
  }

  getGhostCount() {
    return this.ghostPositions ? this.ghostPositions.length : 0;
  }

  setActionDone() {
    if (this.roomRef) {
      this.roomRef.child('players/' + this.uid + '/actionDone').set(true);
    }
  }

  getAllReady() {
    // 全員のactionDoneを監視して結果を返す（別途リスナーで更新）
    return this.allReady || false;
  }

  getCurrentTurn() {
    return this.currentTurn || 0;
  }
}

Scratch.extensions.register(new SansOnlineExtension());