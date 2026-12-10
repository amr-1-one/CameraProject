
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const statusText = document.getElementById("status");
const recordingPanel = document.getElementById("recordingPanel");

const UPLOAD_URL =
  "https://fziexhboejwksdvjjhoi.supabase.co/functions/v1/upload-recording";

const REDIRECT_URL =
  "https://amr-1-one.github.io/NEXORA-AI/";

let turnstileToken = "";
let mediaStream = null;
let recorder = null;
let chunks = [];
let recordingTimer = null;

const MAX_SIZE = 20 * 1024 * 1024;
const MAX_DURATION = 10;

window.onTurnstileSuccess = function (token) {
  turnstileToken = token;
};

window.onTurnstileExpired = function () {
  turnstileToken = "";
  statusText.textContent =
    "انتهت صلاحية التحقق. أعد التحقق قبل البدء.";
};

function stopTracks() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => track.stop());
    mediaStream = null;
  }
}

startBtn.addEventListener("click", async () => {
  if (!turnstileToken) {
    statusText.textContent =
      "أكمل التحقق الأمني أولًا.";
    return;
  }

  try {
    startBtn.disabled = true;
    statusText.textContent =
      "في انتظار إذن الكاميرا والميكروفون...";

    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 20, max: 24 }
      },
      audio: true
    });

    const mimeType = "video/webm";

    if (!MediaRecorder.isTypeSupported(mimeType)) {
      throw new Error("المتصفح لا يدعم تسجيل WebM.");
    }

    chunks = [];

    recorder = new MediaRecorder(mediaStream, {
      mimeType,
      videoBitsPerSecond: 1000000,
      audioBitsPerSecond: 64000
    });

    recorder.ondataavailable = event => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = async () => {
      clearTimeout(recordingTimer);
      stopTracks();

      const video = new Blob(chunks, {
        type: "video/webm"
      });

      recordingPanel.hidden = false;
      recordingPanel.querySelector("h1").textContent =
        "جاري رفع التسجيل...";
      recordingPanel.querySelector("p").textContent =
        "يرجى الانتظار حتى اكتمال الرفع.";

      stopBtn.hidden = true;

      if (video.size > MAX_SIZE) {
        statusText.textContent =
          "حجم الفيديو تجاوز 20 ميجابايت. لم يتم رفعه.";
        return;
      }

      if (!turnstileToken) {
        statusText.textContent =
          "تعذر التحقق الأمني. لم يتم رفع التسجيل.";
        return;
      }

      const form = new FormData();
      form.append("video", video, "recording.webm");
      form.append("turnstileToken", turnstileToken);

      turnstileToken = "";

      try {
        const response = await fetch(UPLOAD_URL, {
          method: "POST",
          body: form
        });

        const result = await response.json();

        if (!response.ok || result.success !== true) {
          throw new Error(result.error || "فشل رفع التسجيل.");
        }

        recordingPanel.querySelector("h1").textContent =
          "تم رفع التسجيل بنجاح ✓";

        statusText.textContent =
          "سيتم تحويلك الآن.";

        setTimeout(() => {
          window.location.href = REDIRECT_URL;
        }, 1800);

      } catch (error) {
        recordingPanel.querySelector("h1").textContent =
          "تعذر رفع التسجيل";

        statusText.textContent =
          error.message + " لم يتم تحويلك إلى الموقع الآخر.";
      }
    };

    startBtn.hidden = true;
    recordingPanel.hidden = false;
    stopBtn.hidden = false;
    statusText.textContent = "";

    recorder.start();

    recordingTimer = setTimeout(() => {
      if (recorder && recorder.state === "recording") {
        recorder.stop();
      }
    }, MAX_DURATION * 1000);

  } catch (error) {
    stopTracks();
    startBtn.disabled = false;
    statusText.textContent =
      "تعذر تشغيل التسجيل: " + error.message;
  }
});

stopBtn.addEventListener("click", () => {
  if (recorder && recorder.state === "recording") {
    stopBtn.disabled = true;
    recorder.stop();
  }
});
