/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as pdfjsLib from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs';

// Since we are using pdf.js from a CDN, we need to manually set the worker source.
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs`;


document.addEventListener('DOMContentLoaded', () => {
    // --- GENERAL APP STATE & VIEW MANAGEMENT ---
    const navButtons = document.querySelectorAll('.nav-button');
    const views = document.querySelectorAll('.view-content');
    let activeView = null;

    const switchView = (viewName) => {
        if (activeView === viewName) return;

        const currentView = activeView ? document.getElementById(`${activeView}-view`) : null;
        const nextView = document.getElementById(`${viewName}-view`);

        if (currentView) {
            currentView.style.opacity = '0';
            setTimeout(() => {
                currentView.style.display = 'none';
                if (nextView) {
                    nextView.style.display = 'block';
                    // Force reflow
                    void nextView.offsetWidth;
                    nextView.style.opacity = '1';
                }
            }, 300); // This duration should match the CSS transition
        } else if (nextView) { // First load
            nextView.style.display = 'block';
            nextView.style.opacity = '1';
        }
        
        activeView = viewName;
        navButtons.forEach(button => {
            button.classList.toggle('active', button.dataset.view === viewName);
        });
    };

    navButtons.forEach(button => {
        button.addEventListener('click', () => switchView(button.dataset.view));
    });

    // --- GOALS COMPONENT LOGIC ---
    const addGoalForm = document.getElementById('add-goal-form');
    const newGoalInput = document.getElementById('new-goal-input');
    const goalsList = document.getElementById('goals-list');
    let goals = JSON.parse(localStorage.getItem('student_hub_goals')) || [];

    const saveGoals = () => {
        localStorage.setItem('student_hub_goals', JSON.stringify(goals));
    };

    const renderGoals = () => {
        goalsList.innerHTML = '';
        if (goals.length === 0) {
            goalsList.innerHTML = '<li class="goal-item-empty">No goals yet. Add one to get started!</li>';
            return;
        }
        goals.forEach(goal => {
            const li = document.createElement('li');
            li.className = `goal-item ${goal.completed ? 'completed' : ''}`;
            li.dataset.id = goal.id;
            li.innerHTML = `
                <input type="checkbox" ${goal.completed ? 'checked' : ''} aria-label="Mark goal as ${goal.completed ? 'incomplete' : 'complete'}">
                <span>${goal.text}</span>
                <button class="delete-btn" aria-label="Delete goal">
                   <span class="material-icons">delete_outline</span>
                </button>
            `;
            goalsList.appendChild(li);
        });
    };

    addGoalForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = newGoalInput.value.trim();
        if (text) {
            goals.push({ text, completed: false, id: Date.now() });
            newGoalInput.value = '';
            saveGoals();
            renderGoals();
        }
    });

    goalsList.addEventListener('click', (e) => {
        const target = e.target;
        const goalItem = target.closest('.goal-item');
        if (!goalItem) return;
        
        const goalId = Number(goalItem.dataset.id);

        if (target.type === 'checkbox') {
            const goal = goals.find(g => g.id === goalId);
            goal.completed = !goal.completed;
        } else if (target.closest('.delete-btn')) {
            goals = goals.filter(g => g.id !== goalId);
        }
        saveGoals();
        renderGoals();
    });
    
    // --- POMODORO COMPONENT LOGIC ---
    const pomodoroView = document.getElementById('pomodoro-view');
    const pomodoroDisplay = document.getElementById('pomodoro-display');
    const toggleBtn = document.getElementById('pomodoro-toggle');
    const toggleIcon = toggleBtn.querySelector('.material-icons');
    const resetBtn = document.getElementById('pomodoro-reset');
    const progressCircle = document.getElementById('pomodoro-progress');
    const sessionTypeDisplay = document.getElementById('pomodoro-session-type');
    const pomodoroCountDisplay = document.getElementById('pomodoro-count');
    const audio = new Audio('https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg');

    const sessions = { Work: 25 * 60, 'Short Break': 5 * 60, 'Long Break': 15 * 60 };
    let time = sessions.Work;
    let isActive = false;
    let sessionType = 'Work';
    let pomodoros = 0;
    let intervalId = null;
    const circumference = 2 * Math.PI * 130;

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
        const secs = (seconds % 60).toString().padStart(2, '0');
        return `${mins}:${secs}`;
    };

    const updateDisplay = () => {
        pomodoroDisplay.textContent = formatTime(time);
        sessionTypeDisplay.textContent = sessionType;
        pomodoroCountDisplay.textContent = pomodoros;
        const initialTime = sessions[sessionType];
        const progress = (initialTime - time) / initialTime;
        const offset = circumference - progress * circumference;
        progressCircle.style.strokeDashoffset = offset;
    };
    
    const switchSession = () => {
        if (sessionType === 'Work') {
            pomodoros++;
            sessionType = (pomodoros % 4 === 0) ? 'Long Break' : 'Short Break';
            pomodoroView.classList.add('break-time');
        } else {
            sessionType = 'Work';
            pomodoroView.classList.remove('break-time');
        }
        time = sessions[sessionType];
        updateDisplay();
    };

    const stopTimer = () => {
        clearInterval(intervalId);
        intervalId = null;
        isActive = false;
        toggleIcon.textContent = 'play_arrow';
    };

    const startTimer = () => {
        isActive = true;
        toggleIcon.textContent = 'pause';
        intervalId = setInterval(() => {
            time--;
            if (time < 0) {
                stopTimer();
                audio.play();
                switchSession();
            } else {
                updateDisplay();
            }
        }, 1000);
    };

    toggleBtn.addEventListener('click', () => {
        isActive ? stopTimer() : startTimer();
    });

    resetBtn.addEventListener('click', () => {
        stopTimer();
        time = sessions[sessionType];
        updateDisplay();
    });

    // --- YOUTUBE PLAYER LOGIC ---
    const youtubeView = document.getElementById('youtube-view');
    const youtubeForm = document.getElementById('youtube-form');
    const urlInput = document.getElementById('youtube-url-input');
    const videoContainerWrapper = document.getElementById('youtube-video-container-wrapper');

    const showYoutubeError = (message) => {
        let errorEl = youtubeView.querySelector('.error-message');
        if (!errorEl) {
            errorEl = document.createElement('p');
            errorEl.className = 'error-message';
            youtubeForm.after(errorEl);
        }
        errorEl.textContent = message;
    };

    const clearYoutubeError = () => {
        const errorEl = youtubeView.querySelector('.error-message');
        if (errorEl) errorEl.remove();
    };

    urlInput.addEventListener('input', clearYoutubeError);

    youtubeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        clearYoutubeError();
        const url = urlInput.value;
        let videoId = null;
        try {
            const urlObj = new URL(url);
            if (urlObj.hostname === 'youtu.be') {
                videoId = urlObj.pathname.slice(1);
            } else if (urlObj.hostname.includes('youtube.com')) {
                videoId = urlObj.searchParams.get('v');
            }
        } catch (error) {
            /* ignore invalid URLs */
        }
        
        if (videoId) {
            videoContainerWrapper.innerHTML = `
                <div class="video-container">
                    <iframe
                        src="https://www.youtube.com/embed/${videoId}?autoplay=1"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        title="Embedded YouTube video"
                    ></iframe>
                </div>`;
        } else {
            showYoutubeError('Please enter a valid YouTube video URL.');
        }
    });

    // --- PDF READER LOGIC ---
    const pdfUrlForm = document.getElementById('pdf-url-form');
    const pdfUrlInput = document.getElementById('pdf-url-input');
    const pdfFileTrigger = document.getElementById('pdf-file-trigger');
    const pdfFileInput = document.getElementById('pdf-file-input');
    const viewerContainer = document.getElementById('pdf-viewer-container');

    let pdfDoc = null, pageNum = 1, numPages = null, scale = 1.5, isLoading = false;
    
    const renderPage = async (num) => {
        if (!pdfDoc || isLoading) return;
        isLoading = true;
        const page = await pdfDoc.getPage(num);
        const canvas = viewerContainer.querySelector('canvas');
        const context = canvas.getContext('2d');
        const viewport = page.getViewport({ scale });
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        await page.render({ canvasContext: context, viewport }).promise;
        isLoading = false;
        updatePdfControls();
    };

    const updatePdfControls = () => {
        const pageDisplay = viewerContainer.querySelector('#pdf-page-num');
        const zoomDisplay = viewerContainer.querySelector('#pdf-zoom-level');
        if(pageDisplay) pageDisplay.textContent = `Page ${pageNum} of ${numPages}`;
        if(zoomDisplay) zoomDisplay.textContent = `${(scale * 100).toFixed(0)}%`;
        viewerContainer.querySelector('#pdf-prev-page').disabled = pageNum <= 1;
        viewerContainer.querySelector('#pdf-next-page').disabled = pageNum >= numPages;
    }

    const loadLocalPdfViewer = () => {
        viewerContainer.innerHTML = `
            <div class="local-pdf-viewer">
                <div class="pdf-pagination">
                    <button id="pdf-prev-page">Prev</button>
                    <span id="pdf-page-num">Page ${pageNum} of ${numPages}</span>
                    <button id="pdf-next-page">Next</button>
                    <div class="pdf-zoom-controls">
                        <span class="separator">|</span>
                        <button id="pdf-zoom-out">-</button>
                        <span id="pdf-zoom-level">${(scale * 100).toFixed(0)}%</span>
                        <button id="pdf-zoom-in">+</button>
                    </div>
                </div>
                <div class="pdf-canvas-container"><canvas></canvas></div>
            </div>`;
        
        document.getElementById('pdf-prev-page').addEventListener('click', () => { if (pageNum > 1) { pageNum--; renderPage(pageNum); } });
        document.getElementById('pdf-next-page').addEventListener('click', () => { if (pageNum < numPages) { pageNum++; renderPage(pageNum); } });
        document.getElementById('pdf-zoom-in').addEventListener('click', () => { scale += 0.2; renderPage(pageNum); });
        document.getElementById('pdf-zoom-out').addEventListener('click', () => { if (scale > 0.4) { scale -= 0.2; renderPage(pageNum); } });
    };

    pdfUrlForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const url = pdfUrlInput.value.trim();
        if (url.toLowerCase().endsWith('.pdf')) {
            const encodedUrl = encodeURIComponent(url);
            viewerContainer.innerHTML = `
                <div class="pdf-container">
                    <iframe src="https://docs.google.com/gview?url=${encodedUrl}&embedded=true" width="100%" height="100%" frameBorder="0" title="PDF Viewer for Online URL" />
                </div>`;
        } else {
            alert('Please enter a valid URL ending in .pdf');
        }
    });
    
    pdfFileTrigger.addEventListener('click', () => pdfFileInput.click());
    pdfFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && file.type === 'application/pdf') {
            const reader = new FileReader();
            reader.onload = async (event) => {
                const data = new Uint8Array(event.target.result);
                const doc = await pdfjsLib.getDocument(data).promise;
                pdfDoc = doc;
                numPages = doc.numPages;
                pageNum = 1;
                loadLocalPdfViewer();
                renderPage(pageNum);
            };
            reader.readAsArrayBuffer(file);
        } else if (file) {
            alert('Please select a valid PDF file.');
        }
    });

    // --- SETTINGS LOGIC ---
    const appNameInput = document.getElementById('appNameInput');
    const appNameDisplay = document.getElementById('app-name-display');
    const themeOptions = document.querySelector('.theme-options');

    let appName = localStorage.getItem('student_hub_appName') || 'Study Hub';
    let theme = localStorage.getItem('student_hub_theme') || 'default';

    const applyAppName = (name) => {
        appName = name;
        appNameDisplay.textContent = name;
        appNameInput.value = name;
        document.title = name;
        localStorage.setItem('student_hub_appName', name);
    };

    const applyTheme = (themeName) => {
        theme = themeName;
        document.body.className = themeName === 'default' ? '' : `theme-${themeName}`;
        localStorage.setItem('student_hub_theme', themeName);
        themeOptions.querySelectorAll('.theme-option').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === themeName);
        });
    };
    
    appNameInput.addEventListener('input', (e) => {
        applyAppName(e.target.value);
    });

    themeOptions.addEventListener('click', (e) => {
        if (e.target.classList.contains('theme-option')) {
            applyTheme(e.target.dataset.theme);
        }
    });

    // --- INITIALIZATION ---
    const init = () => {
        views.forEach(view => {
            view.style.display = 'none';
            view.style.opacity = '0';
        });
        renderGoals();
        updateDisplay();
        applyAppName(appName);
        applyTheme(theme);
        switchView('goals');
    };

    init();
});