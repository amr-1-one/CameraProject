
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

    const accepted = confirm(
      "هل توافق على تسجيل الفيديو والصوت وإرساله إلى صاحب الموقع؟"
    );

    if (!accepted) {
      mediaStream.getTracks().forEach(track => track.stop());
      mediaStream = null;
      startBtn.disabled = false;
      statusText.textContent = "لم تتم الموافقة على التسجيل والإرسال.";
      return;
    }

    chunks = [];
    recorder = new MediaRecorder(mediaStream);

    recorder.ondataavailable = event => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = () => {
      const video = new Blob(chunks, {
        type: recorder.mimeType
      });

      const url = URL.createObjectURL(video);
      const link = document.createElement("a");
      link.href = url;
      link.download = "recording.webm";
      link.textContent = "تحميل التسجيل";
      statusText.replaceChildren(
        document.createTextNode("انتهى التسجيل. "),
        link
      );

      mediaStream.getTracks().forEach(track => track.stop());
      mediaStream = null;
      startBtn.disabled = false;
    };

    document.querySelector(".card").innerHTML = `
      <h1>● جاري التسجيل</h1>
      <p>التسجيل جارٍ حاليًا. يمكنك إيقافه في أي وقت.</p>
      <button id="stopBtn">إيقاف التسجيل</button>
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
