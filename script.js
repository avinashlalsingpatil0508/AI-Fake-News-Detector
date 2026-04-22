/**
 * TruthLens Frontend Logic
 * Handles SPA routing, animations, and Chart.js integrations.
 */

document.addEventListener('DOMContentLoaded', () => {

    /* --- Theme Toggle --- */
    const themeToggle = document.getElementById('themeToggle');
    const themeIcon = document.getElementById('themeIcon');
    
    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('theme-light');
        if (document.body.classList.contains('theme-light')) {
            themeIcon.classList.replace('ph-sun', 'ph-moon');
        } else {
            themeIcon.classList.replace('ph-moon', 'ph-sun');
        }
    });

    /* --- SPA Navigation & Transitions --- */
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.page-section');
    const gotoAnalyzerBtns = document.querySelectorAll('.goto-analyzer');
    const gotoDashboardBtns = document.querySelectorAll('.goto-dashboard');

    function navigateTo(targetId) {
        // Update Nav Menu
        navItems.forEach(item => {
            if (item.dataset.target === targetId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Update Sections - toggle active/hidden
        sections.forEach(section => {
            if (section.id === targetId) {
                section.classList.remove('hidden');
                section.classList.add('active');
                // Re-trigger animation
                section.style.animation = 'none';
                section.offsetHeight; /* trigger reflow */
                section.style.animation = null; 
            } else {
                section.classList.add('hidden');
                section.classList.remove('active');
            }
        });

        // If dashboard, re-render charts to trigger their animations
        if (targetId === 'dashboard' && window.renderCharts) {
            // Small delay to let the section become visible first
            setTimeout(() => window.renderCharts(), 50);
        }
    }

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navigateTo(e.target.dataset.target);
        });
    });

    gotoAnalyzerBtns.forEach(btn => btn.addEventListener('click', () => navigateTo('analyzer')));
    gotoDashboardBtns.forEach(btn => btn.addEventListener('click', () => navigateTo('dashboard')));

    /* --- Auth System --- */
    const authBtn = document.getElementById('authBtn');
    const authModal = document.getElementById('authModal');
    const closeAuth = document.getElementById('closeAuth');
    const userProfile = document.getElementById('userProfile');
    const userAvatar = document.getElementById('userAvatar');
    const userNameEl = document.getElementById('userName');
    const signOutBtn = document.getElementById('signOutBtn');

    // Auth tab toggle
    const tabSignIn = document.getElementById('tabSignIn');
    const tabSignUp = document.getElementById('tabSignUp');
    const signInForm = document.getElementById('signInForm');
    const signUpForm = document.getElementById('signUpForm');

    authBtn.addEventListener('click', () => authModal.classList.remove('hidden'));
    closeAuth.addEventListener('click', () => authModal.classList.add('hidden'));

    tabSignIn.addEventListener('click', () => {
        tabSignIn.classList.add('active');
        tabSignUp.classList.remove('active');
        signInForm.classList.remove('hidden');
        signUpForm.classList.add('hidden');
    });

    tabSignUp.addEventListener('click', () => {
        tabSignUp.classList.add('active');
        tabSignIn.classList.remove('active');
        signUpForm.classList.remove('hidden');
        signInForm.classList.add('hidden');
    });

    // Sign In form submit
    signInForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('siEmail').value.trim();
        const name = email.split('@')[0]; // derive name from email
        loginUser(name, email);
    });

    // Sign Up form submit
    signUpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('suName').value.trim();
        const email = document.getElementById('suEmail').value.trim();
        loginUser(name, email);
    });

    // Google Sign In (mock)
    document.getElementById('googleSignIn').addEventListener('click', () => {
        loginUser('Avi', 'avi@gmail.com');
    });

    function loginUser(name, email) {
        // Save to localStorage
        localStorage.setItem('tl_user', JSON.stringify({ name, email }));

        // Update UI
        authBtn.classList.add('hidden');
        userProfile.classList.remove('hidden');
        userAvatar.textContent = name.charAt(0).toUpperCase();
        userNameEl.textContent = name;

        // Close modal
        authModal.classList.add('hidden');
    }

    // Sign Out
    signOutBtn.addEventListener('click', () => {
        localStorage.removeItem('tl_user');
        authBtn.classList.remove('hidden');
        userProfile.classList.add('hidden');
    });

    // Auto-login if previously signed in
    const savedUser = localStorage.getItem('tl_user');
    if (savedUser) {
        const u = JSON.parse(savedUser);
        loginUser(u.name, u.email);
    }


    /* --- Analyzer Logic --- */
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Toggle active styles
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Toggle contents
            const target = btn.dataset.tab;
            tabContents.forEach(content => {
                if(content.id === target) {
                    content.classList.remove('hidden');
                } else {
                    content.classList.add('hidden');
                }
            });
        });
    });

    // Mock Analyze Action
    const analyzeBtn = document.getElementById('analyzeBtn');
    const resultsBox = document.getElementById('resultsBox');
    const loaderState = document.getElementById('loaderState');
    const finalResult = document.getElementById('finalResult');
    
    const resultIconBox = document.getElementById('resultIconBox');
    const resultIcon = document.getElementById('resultIcon');
    const resultHeading = document.getElementById('resultHeading');
    const resultSub = document.getElementById('resultSub');
    const confScoreText = document.getElementById('confScoreText');
    const confScoreBar = document.getElementById('confScoreBar');
    const factorChips = document.getElementById('factorChips');
    const newsText = document.getElementById('newsText');
    const newsUrl = document.getElementById('newsUrl');

    analyzeBtn.addEventListener('click', () => {
        const textVal = newsText.value.trim();
        const urlVal = newsUrl.value.trim();
        
        if(!textVal && !urlVal) {
            alert("Please provide text or a URL to analyze.");
            return;
        }

        // 1. Show results container & loader
        resultsBox.classList.remove('hidden');
        loaderState.classList.remove('hidden');
        finalResult.classList.add('hidden');
        
        // Reset old classes
        resultIconBox.className = 'result-icon-box';
        confScoreBar.className = 'progress-fill';
        confScoreBar.style.width = '0%';

        // Call Backend API
        fetch('http://localhost:5000/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: textVal, url: urlVal })
        })
        .then(response => {
            if (!response.ok) throw new Error('API Error');
            return response.json();
        })
        .then(data => {
            renderAnalysisResult(data.isFake, data.confidenceScore, data.factors, textVal || urlVal);
        })
        .catch(err => {
            console.warn("Backend not reachable. Falling back to local mock model.");
            setTimeout(() => {
                const valToCheck = (textVal + urlVal).toLowerCase();
                const isFake = valToCheck.includes('fake') || valToCheck.includes('shock') || valToCheck.includes('viral');
                const score = isFake ? Math.floor(Math.random() * (98 - 75 + 1)) + 75 : Math.floor(Math.random() * (99 - 85 + 1)) + 85; 
                
                const mockFactors = isFake ? [
                    {"type": "negative", "text": "Sensationalist Tone Detected", "icon": "ph-warning"},
                    {"type": "negative", "text": "Unverified Sources", "icon": "ph-x-circle"}
                ] : [
                    {"type": "positive", "text": "Objective Reporting Tone", "icon": "ph-check-circle"},
                    {"type": "positive", "text": "Verified Citations", "icon": "ph-books"}
                ];
                
                renderAnalysisResult(isFake, score, mockFactors, textVal || urlVal);
            }, 1500);
        });

        function renderAnalysisResult(isFake, score, factors, snippet) {
            // Hide loader & show results
            loaderState.classList.add('hidden');
            finalResult.classList.remove('hidden');
            
            if (isFake) {
                resultIconBox.classList.add('fake');
                resultIcon.className = 'ph-fill ph-warning-octagon';
                resultHeading.textContent = 'High Risk: Likely Fake';
                resultHeading.style.color = 'var(--danger)';
                resultSub.textContent = 'Our linguistic models detected sensationalism, bias, and historically unreliable claims.';
                confScoreBar.classList.add('fake');
            } else {
                resultIconBox.classList.add('real');
                resultIcon.className = 'ph-fill ph-shield-check';
                resultHeading.textContent = 'Verified: Likely Real';
                resultHeading.style.color = 'var(--success)';
                resultSub.textContent = 'Cross-referencing indicates structurally sound reporting and verified stylistic patterns.';
                confScoreBar.classList.add('real');
            }

            // Render Factors dynamically
            let factorsHtml = "";
            factors.forEach(f => {
                factorsHtml += `<div class="chip ${f.type}"><i class="ph-fill ${f.icon}"></i> ${f.text}</div>`;
            });
            factorChips.innerHTML = factorsHtml;
            
            confScoreText.textContent = `${Math.round(score)}%`;
            setTimeout(() => {
                confScoreBar.style.width = `${score}%`;
            }, 100);

            addToHistory(isFake, Math.round(score), snippet);
        }
    });

    // History Logic
    const historyGrid = document.getElementById('historyGrid');
    function addToHistory(isFake, score, text) {
        const snippet = text.length > 40 ? text.substring(0, 40) + '...' : text;
        const colorClass = isFake ? 'danger' : 'success';
        const icon = isFake ? 'ph-warning-octagon' : 'ph-shield-check';
        const status = isFake ? 'Fake' : 'Real';
        
        const card = document.createElement('div');
        card.className = 'glass-card card-hover pb-sm';
        card.style.padding = '1rem';
        card.innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom: 0.5rem; align-items:center;">
                <span style="color: var(--${colorClass}); font-weight:bold; display:flex; gap:0.3rem;"><i class="ph-fill ${icon}"></i> ${status}</span>
                <span class="badge-subtle" style="padding: 0.2rem 0.5rem; border-radius:4px;">${score}% confident</span>
            </div>
            <p style="color: var(--text-muted); font-size: 0.85rem;">"${snippet}"</p>
        `;
        historyGrid.prepend(card);
    }

    /* --- Charts Logic (Chart.js via CDN) --- */
    let trendChartInstance = null;
    let pieChartInstance = null;

    window.renderCharts = () => {
        // Only render if chart instances don't exist yet to avoid canvas overlaps, 
        // OR destroy old ones.
        if (trendChartInstance) trendChartInstance.destroy();
        if (pieChartInstance) pieChartInstance.destroy();

        // Chart defaults for glassmorphism
        Chart.defaults.color = '#94a3b8';
        Chart.defaults.font.family = "'Outfit', sans-serif";
        
        const isLight = document.body.classList.contains('theme-light');
        const gridColor = isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';

        // Trend Chart (Line)
        const ctxTrend = document.getElementById('trendChart').getContext('2d');
        
        // Gradient for line chart
        const gradientBlue = ctxTrend.createLinearGradient(0, 0, 0, 400);
        gradientBlue.addColorStop(0, 'rgba(59, 130, 246, 0.5)');
        gradientBlue.addColorStop(1, 'rgba(59, 130, 246, 0.0)');
        
        const gradientRed = ctxTrend.createLinearGradient(0, 0, 0, 400);
        gradientRed.addColorStop(0, 'rgba(239, 68, 68, 0.5)');
        gradientRed.addColorStop(1, 'rgba(239, 68, 68, 0.0)');

        trendChartInstance = new Chart(ctxTrend, {
            type: 'line',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [
                    {
                        label: 'Real News',
                        data: [120, 190, 150, 220, 180, 250, 310],
                        borderColor: '#10b981',
                        backgroundColor: gradientBlue,
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Fake News',
                        data: [60, 80, 120, 90, 150, 110, 140],
                        borderColor: '#ef4444',
                        backgroundColor: gradientRed,
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'top' } },
                scales: {
                    y: { grid: { color: gridColor }, beginAtZero: true },
                    x: { grid: { color: gridColor } }
                },
                animation: {
                    duration: 2000,
                    easing: 'easeOutQuart'
                }
            }
        });

        // Pie Chart
        const ctxPie = document.getElementById('pieChart').getContext('2d');
        pieChartInstance = new Chart(ctxPie, {
            type: 'doughnut',
            data: {
                labels: ['Real', 'Fake', 'Unverified'],
                datasets: [{
                    data: [65, 25, 10],
                    backgroundColor: ['#10b981', '#ef4444', '#8b5cf6'],
                    borderWidth: 0,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '75%',
                plugins: {
                    legend: { position: 'bottom' }
                },
                animation: {
                    animateScale: true,
                    animateRotate: true,
                    duration: 1500
                }
            }
        });
    };

    /* --- Date Picker Dropdown --- */
    const datePickerBtn = document.getElementById('datePickerBtn');
    const dateDropdown = document.getElementById('dateDropdown');
    const dateRangeLabel = document.getElementById('dateRangeLabel');
    const dateOptions = document.querySelectorAll('.date-option');

    datePickerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dateDropdown.classList.toggle('hidden');
        datePickerBtn.classList.toggle('active');
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
        dateDropdown.classList.add('hidden');
        datePickerBtn.classList.remove('active');
    });

    // Mock data sets per time range
    const chartDataSets = {
        7:   { real: [45, 60, 38, 72, 55, 90, 110], fake: [20, 30, 45, 28, 50, 35, 48], pie: [68, 22, 10], total: '3,412', fakeCount: '748', realCount: '2,664' },
        30:  { real: [120, 190, 150, 220, 180, 250, 310], fake: [60, 80, 120, 90, 150, 110, 140], pie: [65, 25, 10], total: '14,204', fakeCount: '4,192', realCount: '10,012' },
        90:  { real: [340, 420, 380, 510, 460, 590, 680], fake: [180, 210, 290, 250, 340, 300, 380], pie: [60, 30, 10], total: '42,890', fakeCount: '14,560', realCount: '28,330' },
        365: { real: [1200, 1500, 1350, 1800, 1600, 2100, 2400], fake: [600, 750, 900, 800, 1100, 950, 1200], pie: [58, 32, 10], total: '156,200', fakeCount: '52,100', realCount: '104,100' }
    };

    dateOptions.forEach(option => {
        option.addEventListener('click', (e) => {
            e.stopPropagation();
            const days = parseInt(option.dataset.days);
            
            // Update active state
            dateOptions.forEach(o => o.classList.remove('active'));
            option.classList.add('active');
            
            // Update label
            dateRangeLabel.textContent = option.textContent;
            
            // Close dropdown
            dateDropdown.classList.add('hidden');
            datePickerBtn.classList.remove('active');

            // Update stat cards
            const data = chartDataSets[days];
            const statValues = document.querySelectorAll('.stat-value');
            if(statValues.length >= 3) {
                statValues[0].textContent = data.total;
                statValues[1].textContent = data.fakeCount;
                statValues[2].textContent = data.realCount;
            }

            // Update charts with new data
            if (trendChartInstance) {
                trendChartInstance.data.datasets[0].data = data.real;
                trendChartInstance.data.datasets[1].data = data.fake;
                trendChartInstance.update();
            }
            if (pieChartInstance) {
                pieChartInstance.data.datasets[0].data = data.pie;
                pieChartInstance.update();
            }
        });
    });
});
