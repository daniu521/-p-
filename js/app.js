(function() {
  'use strict';

  const previewCanvas = document.getElementById('previewCanvas');
  const resultCanvas = document.getElementById('resultCanvas');
  const titleInput = document.getElementById('titleInput');
  const textInput = document.getElementById('textInput');
  const fontSizeInput = document.getElementById('fontSizeInput');
  const fontSizeValue = document.getElementById('fontSizeValue');
  const avatarInput = document.getElementById('avatarInput');
  const avatarCanvas = document.getElementById('avatarCanvas');
  const generateBtn = document.getElementById('generateBtn');
  const saveBtn = document.getElementById('saveBtn');
  const loadingOverlay = document.getElementById('loadingOverlay');
  const resultModal = document.getElementById('resultModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const regenerateBtn = document.getElementById('regenerateBtn');
  const downloadBtn = document.getElementById('downloadBtn');

  const CANVAS_WIDTH = 1080;
  const CANVAS_HEIGHT = 1350;

  const config = {
    bgColor: '#0d0d0d',
    avatar: {
      x: 100,
      y: 120,
      size: 130
    },
    title: {
      x: 270,
      y: 205,
      fontSize: 56,
      color: '#ffffff',
      fontWeight: 'bold'
    },
    text: {
      x: 200,
      startY: 320,
      lineHeight: 76,
      fontSize: 56,
      color: '#ffffff',
      fontWeight: '500'
    }
  };

  let avatarImage = null;
  let debounceTimer = null;

  function init() {
    setupCanvasSize(previewCanvas, 0.5);
    loadAvatar();
    bindEvents();
    updatePreview();
    updateAvatarPreview();
  }

  function setupCanvasSize(canvas, scale) {
    canvas.width = CANVAS_WIDTH * scale;
    canvas.height = CANVAS_HEIGHT * scale;
  }

  function loadAvatar() {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function() {
      avatarImage = img;
      updatePreview();
    };
    img.onerror = function() {
      avatarImage = null;
      updatePreview();
    };
    img.src = 'assets/avatar.png';
  }

  function generateAvatarDataUrl() {
    const tempCanvas = document.createElement('canvas');
    const size = 260;
    tempCanvas.width = size;
    tempCanvas.height = size;
    const ctx = tempCanvas.getContext('2d');

    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.arc(size/2, size/2, size/2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#888888';
    ctx.beginPath();
    ctx.arc(size/2, size/2 + 10, size * 0.38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(size/2 - 25, size/2 - 5, 18, 0, Math.PI * 2);
    ctx.arc(size/2 + 25, size/2 - 5, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(size/2 - 25, size/2 - 5, 8, 0, Math.PI * 2);
    ctx.arc(size/2 + 25, size/2 - 5, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(size/2, size/2 + 20, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff8c00';
    ctx.beginPath();
    ctx.ellipse(size/2, size/2 - 65, 50, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff6600';
    ctx.fillRect(size/2 - 45, size/2 - 70, 90, 8);

    ctx.fillStyle = '#ffcc00';
    ctx.beginPath();
    ctx.ellipse(size/2, size/2 + 70, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    return tempCanvas.toDataURL('image/png');
  }

  function bindEvents() {
    titleInput.addEventListener('input', scheduleUpdate);
    textInput.addEventListener('input', scheduleUpdate);
    fontSizeInput.addEventListener('input', function() {
      fontSizeValue.textContent = fontSizeInput.value + 'px';
      scheduleUpdate();
    });

    avatarInput.addEventListener('change', handleAvatarUpload);
    generateBtn.addEventListener('click', generateImage);
    saveBtn.addEventListener('click', generateImage);
    closeModalBtn.addEventListener('click', closeModal);
    regenerateBtn.addEventListener('click', closeModal);
    downloadBtn.addEventListener('click', downloadImage);

    resultModal.addEventListener('click', function(e) {
      if (e.target === resultModal) {
        closeModal();
      }
    });
  }

  function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
      const img = new Image();
      img.onload = function() {
        avatarImage = img;
        updateAvatarPreview();
        updatePreview();
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  function updateAvatarPreview() {
    if (!avatarImage || !avatarCanvas) return;
    const ctx = avatarCanvas.getContext('2d');
    const size = avatarCanvas.width;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(size/2, size/2, size/2, 0, Math.PI * 2);
    ctx.clip();

    const scale = Math.max(size / avatarImage.width, size / avatarImage.height);
    const x = (size - avatarImage.width * scale) / 2;
    const y = (size - avatarImage.height * scale) / 2;
    ctx.drawImage(avatarImage, x, y, avatarImage.width * scale, avatarImage.height * scale);
    ctx.restore();
  }

  function scheduleUpdate() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(updatePreview, 100);
  }

  function updatePreview() {
    const ctx = previewCanvas.getContext('2d');
    const scale = previewCanvas.width / CANVAS_WIDTH;

    ctx.save();
    ctx.scale(scale, scale);
    drawImage(ctx, {
      title: titleInput.value || '灰太狼认知论',
      lines: getTextLines(),
      fontSize: parseInt(fontSizeInput.value, 10)
    });
    ctx.restore();
  }

  function getTextLines() {
    const text = textInput.value.trim();
    if (!text) return [];
    return text.split('\n').filter(function(line) {
      return line.trim().length > 0;
    });
  }

  function drawImage(ctx, options) {
    const title = options.title || '灰太狼认知论';
    const lines = options.lines || [];
    const fontSize = options.fontSize || config.text.fontSize;
    const lineHeight = fontSize * 1.55;

    ctx.fillStyle = config.bgColor;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (avatarImage) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(config.avatar.x + config.avatar.size/2, config.avatar.y + config.avatar.size/2, config.avatar.size/2, 0, Math.PI * 2);
      ctx.clip();
      
      const scale = Math.max(config.avatar.size / avatarImage.width, config.avatar.size / avatarImage.height);
      const x = config.avatar.x + (config.avatar.size - avatarImage.width * scale) / 2;
      const y = config.avatar.y + (config.avatar.size - avatarImage.height * scale) / 2;
      ctx.drawImage(avatarImage, x, y, avatarImage.width * scale, avatarImage.height * scale);
      
      ctx.restore();

      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(config.avatar.x + config.avatar.size/2, config.avatar.y + config.avatar.size/2, config.avatar.size/2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.font = 'bold ' + config.title.fontSize + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = config.title.color;
    ctx.textBaseline = 'middle';
    ctx.fillText(title, config.title.x, config.title.y);

    ctx.font = config.text.fontWeight + ' ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = config.text.color;
    ctx.textBaseline = 'top';

    for (let i = 0; i < lines.length; i++) {
      const y = config.text.startY + i * lineHeight;
      ctx.fillText(lines[i], config.text.x, y);
    }
  }

  function generateImage() {
    showLoading();

    setTimeout(function() {
      resultCanvas.width = CANVAS_WIDTH;
      resultCanvas.height = CANVAS_HEIGHT;
      const ctx = resultCanvas.getContext('2d');

      drawImage(ctx, {
        title: titleInput.value || '灰太狼认知论',
        lines: getTextLines(),
        fontSize: parseInt(fontSizeInput.value, 10)
      });

      hideLoading();
      showModal();
    }, 500);
  }

  function downloadImage() {
    try {
      const link = document.createElement('a');
      link.download = '文案配图_' + Date.now() + '.png';
      link.href = resultCanvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      alert('保存失败，请长按图片手动保存');
    }
  }

  function showLoading() {
    loadingOverlay.style.display = 'flex';
  }

  function hideLoading() {
    loadingOverlay.style.display = 'none';
  }

  function showModal() {
    resultModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    resultModal.style.display = 'none';
    document.body.style.overflow = '';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
