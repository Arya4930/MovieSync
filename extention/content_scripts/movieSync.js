(() => {
  if (window.movieSyncLoaded) return;
  window.movieSyncLoaded = true;

  console.log("🎬 MovieSync loaded");

  let ws = null;
  let clientId = Math.floor(Math.random() * 100000);
  let controllerId = null;
  let isRemoteUpdate = false;

  // 🔥 Wait for video element to exist
  function waitForVideo(callback) {
    const interval = setInterval(() => {
      const video = document.querySelector("video");
      if (video) {
        clearInterval(interval);
        callback(video);
      }
    }, 500);
  }

  function connect(video) {
    if (ws) return;

    console.log("🔌 Connecting...");
    ws = new WebSocket("ws://localhost:8080/ws");

    ws.onopen = () => {
      console.log("Connected to WebSocket server.");

      browser.runtime.sendMessage({
        type: "status",
        connected: true,
        clientId: clientId
      });
    };

    ws.onclose = () => {
      console.log("WebSocket connection closed.");
      ws = null;

      browser.runtime.sendMessage({
        type: "status",
        connected: false
      });
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (!video) return;

      if (data.type === "control") {

        controllerId = data.controller;

        if (controllerId === clientId) return;

        console.log("📥 Control received", data);

        isRemoteUpdate = true;

        const drift = Math.abs(video.currentTime - data.time);

        if (drift > 0.3) {
          video.currentTime = data.time;
        }

        if (data.paused) {
          video.pause();
        } else {
          video.play().catch(() => { });
        }

        setTimeout(() => {
          isRemoteUpdate = false;
        }, 200);
      }

      if (data.type === "sync-check") {
        if (data.controller !== clientId) {
          const drift = Math.abs(video.currentTime - data.time);
          if (drift > 0.7) {
            console.log("⚠ Drift correction", drift);
            video.currentTime = data.time;
          }
        }
      }
    };

    video.addEventListener("play", () => {
      if (isRemoteUpdate) return;

      controllerId = clientId;

      ws.send(JSON.stringify({
        type: "control",
        action: "play",
        time: video.currentTime,
        paused: false,
        controller: clientId
      }));

      console.log("▶ Sent play");
    });

    video.addEventListener("pause", () => {
      if (isRemoteUpdate) return;

      controllerId = clientId;

      ws.send(JSON.stringify({
        type: "control",
        action: "pause",
        time: video.currentTime,
        paused: true,
        controller: clientId
      }));

      console.log("⏸ Sent pause");
    });

    video.addEventListener("seeked", () => {
      if (isRemoteUpdate) return;

      controllerId = clientId;

      ws.send(JSON.stringify({
        type: "control",
        action: "seek",
        time: video.currentTime,
        paused: video.paused,
        controller: clientId
      }));

      console.log("⏩ Sent seek");
    });

    setInterval(() => {
      if (!ws || controllerId !== clientId) return;

      ws.send(JSON.stringify({
        type: "sync-check",
        time: video.currentTime,
        paused: video.paused,
        controller: clientId
      }));

      console.log("📡 Heartbeat");
    }, 5000);
  }

  browser.runtime.onMessage.addListener((message) => {
    if (message.command === "connect") {
      waitForVideo(connect);
    }
    if (message.command === "disconnect") {
      if (ws) ws.close();
    }
  });

})();