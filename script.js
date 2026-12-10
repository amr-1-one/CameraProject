
const startBtn = document.getElementById("startBtn");
const statusText = document.getElementById("status");

let mediaStream = null;
let recorder = null;
let chunks = [];

startBtn.addEventListener("click", async () => {
  try {
    startBtn.disabled = true;
    statusText.textContent = "في انتظار إذن الكاميرا والميكروفون...";

    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    chunks = [];
    recorder = new MediaRecorder(mediaStream);

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    recorder.onstop = () => {
      const video = new Blob(chunks, { type: recorder.mimeType });
      const url = URL.createObjectURL(video);

      mediaStream.getTracks().forEach(track => track.stop());
      mediaStream = null;

      document.querySelector(".card").innerHTML = `
        <div class="camera-icon">✓</div>
        <h1>انتهى التسجيل</h1>
        <p>تم حفظ التسجيل مؤقتًا. اضغط لتحميل الفيديو على جهازك.</p>
        <a id="downloadBtn" href="${url}" download="recording.webm">
          تحميل الفيديو
        </a>
      `;
    };

    document.querySelector(".card").innerHTML = `
      <h1>● جاري التسجيل</h1>
      <p>التسجيل جارٍ حاليًا. يمكنك إيقافه في أي وقت.</p>
      <button id="stopBtn" type="button">إيقاف التسجيل</button>
    `;

    recorder.start();

    document.getElementById("stopBtn").addEventListener("click", () => {
      if (recorder && recorder.state === "recording") {
        recorder.stop();
      }
    });

  } catch (error) {
    statusText.textContent =
      "تعذر تشغيل الكاميرا أو الميكروفون. تأكد من منح الإذن.";
    startBtn.disabled = false;
  }
});
