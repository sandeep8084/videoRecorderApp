let mediaStream = null;
let mediaRecorder = null;
let recordedChunks = [];
let recordingStartTime = null;
let timerInterval = null;

// DOM elements
const videoPreview = document.getElementById("videoPreview");
const videoOverlay = document.getElementById("videoOverlay");
const startCameraBtn = document.getElementById("startCamera");
const startRecordBtn = document.getElementById("startRecord");
const stopRecordBtn = document.getElementById("stopRecord");
const stopCameraBtn = document.getElementById("stopCamera");
const recordingIndicator = document.getElementById("recordingIndicator");
const timer = document.getElementById("timer");
const downloadSection = document.getElementById("downloadSection");
const downloadBtn = document.getElementById("downloadBtn");
const status = document.getElementById("status");

// Show status messages
function showStatus(message, type = "success") {
  status.textContent = message;
  status.className = `status ${type}`;
  status.style.display = "block";
  setTimeout(() => {
    status.style.display = "none";
  }, 3000);
}

// Format time for timer display
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

// Update timer
function updateTimer() {
  if (recordingStartTime) {
    const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
    timer.textContent = formatTime(elapsed);
  }
}

// Start camera
async function startCamera() {
  try {
    const constraints = {
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: "user",
      },
      audio: true,
    };

    mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
    videoPreview.srcObject = mediaStream;

    // Hide overlay and show video
    videoOverlay.classList.add("hidden");

    // Update button states
    startCameraBtn.disabled = true;
    startRecordBtn.disabled = false;
    stopCameraBtn.disabled = false;

    showStatus(
      "Camera started successfully! You can now begin recording.",
      "success"
    );
  } catch (error) {
    console.error("Error accessing camera:", error);
    showStatus(
      "Error accessing camera. Please check permissions and try again.",
      "error"
    );
  }
}

// Stop camera
function stopCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
    videoPreview.srcObject = null;

    // Show overlay
    videoOverlay.classList.remove("hidden");

    // Reset button states
    startCameraBtn.disabled = false;
    startRecordBtn.disabled = true;
    stopRecordBtn.disabled = true;
    stopCameraBtn.disabled = true;

    // Hide recording indicator if active
    recordingIndicator.classList.remove("active");

    showStatus("Camera stopped.", "success");
  }
}

// Start recording
function startRecording() {
  if (!mediaStream) return;

  recordedChunks = [];

  try {
    // Use webm format with VP8 codec for better compatibility
    const options = {
      mimeType: "video/webm;codecs=vp8,opus",
    };

    // Fallback for browsers that don't support VP8
    if (!MediaRecorder.isTypeSupported(options.mimeType)) {
      options.mimeType = "video/webm";
    }

    mediaRecorder = new MediaRecorder(mediaStream, options);

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);

      // Create download link
      downloadBtn.onclick = () => {
        const a = document.createElement("a");
        a.href = url;
        a.download = `video-${new Date()
          .toISOString()
          .slice(0, 19)
          .replace(/:/g, "-")}.webm`;
        a.click();
      };

      // Show download section
      downloadSection.classList.add("show");
      showStatus(
        "Recording saved! Click download to save your video.",
        "success"
      );
    };

    mediaRecorder.start(1000); // Collect data every second
    recordingStartTime = Date.now();

    // Start timer
    timerInterval = setInterval(updateTimer, 1000);

    // Update UI
    recordingIndicator.classList.add("active");
    startRecordBtn.disabled = true;
    stopRecordBtn.disabled = false;
    startCameraBtn.disabled = true;
    stopCameraBtn.disabled = true;

    showStatus(
      "Recording started! Speak clearly and look at the camera.",
      "success"
    );
  } catch (error) {
    console.error("Error starting recording:", error);
    showStatus("Error starting recording. Please try again.", "error");
  }
}

// Stop recording
function stopRecording() {
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();

    // Clear timer
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }

    // Update UI
    recordingIndicator.classList.remove("active");
    startRecordBtn.disabled = false;
    stopRecordBtn.disabled = true;
    startCameraBtn.disabled = true;
    stopCameraBtn.disabled = false;

    recordingStartTime = null;
    timer.textContent = "00:00";
  }
}

// Event listeners
startCameraBtn.addEventListener("click", startCamera);
stopCameraBtn.addEventListener("click", stopCamera);
startRecordBtn.addEventListener("click", startRecording);
stopRecordBtn.addEventListener("click", stopRecording);

// Cleanup when page unloads
window.addEventListener("beforeunload", () => {
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
  }
});

// Check for getUserMedia support
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  showStatus(
    "Your browser does not support camera access. Please use a modern browser.",
    "error"
  );
  startCameraBtn.disabled = true;
}
