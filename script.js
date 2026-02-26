/**
 * DaysUntil - Countdown Application
 * Features: Multiple countdowns, presets, progress bars, sharing
 */

class DaysUntil {
    constructor() {
        this.countdowns = [];
        this.loadFromStorage();
        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.render();
        this.startTimer();
        this.checkUrlParams();
    }

    cacheElements() {
        this.eventNameInput = document.getElementById('eventName');
        this.eventDateInput = document.getElementById('eventDate');
        this.addBtn = document.getElementById('addCountdown');
        this.grid = document.getElementById('countdownsGrid');
        this.emptyState = document.getElementById('emptyState');
        this.shareModal = document.getElementById('shareModal');
        this.shareLinkInput = document.getElementById('shareLink');
        this.copyBtn = document.getElementById('copyLink');
        this.closeModalBtn = document.querySelector('.close-btn');
        this.presetBtns = document.querySelectorAll('.preset-btn');
    }

    bindEvents() {
        this.addBtn.addEventListener('click', () => this.addCountdown());
        
        this.presetBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.applyPreset(e.target.dataset.preset));
        });

        this.closeModalBtn.addEventListener('click', () => this.closeModal());
        this.shareModal.addEventListener('click', (e) => {
            if (e.target === this.shareModal) this.closeModal();
        });

        this.copyBtn.addEventListener('click', () => this.copyShareLink());

        // Enter key support
        this.eventNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.eventDateInput.focus();
        });
    }

    applyPreset(preset) {
        const now = new Date();
        let date = new Date();
        let name = '';

        switch(preset) {
            case 'christmas':
                name = '🎄 Christmas';
                date.setMonth(11, 25); // December 25
                date.setHours(0, 0, 0, 0);
                if (date < now) {
                    date.setFullYear(date.getFullYear() + 1);
                }
                break;
            case 'newyear':
                name = '🎉 New Year';
                date.setFullYear(date.getFullYear() + 1);
                date.setMonth(0, 1); // January 1
                date.setHours(0, 0, 0, 0);
                break;
            case 'birthday':
                name = '🎂 My Birthday';
                // Default to 30 days from now
                date.setDate(date.getDate() + 30);
                date.setHours(0, 0, 0, 0);
                break;
        }

        this.eventNameInput.value = name;
        this.eventDateInput.value = this.formatDateTimeLocal(date);
    }

    formatDateTimeLocal(date) {
        const pad = (n) => n.toString().padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    addCountdown() {
        const name = this.eventNameInput.value.trim();
        const dateStr = this.eventDateInput.value;

        if (!name || !dateStr) {
            this.showToast('Please enter both event name and date!', 'error');
            return;
        }

        const targetDate = new Date(dateStr);
        if (isNaN(targetDate.getTime())) {
            this.showToast('Invalid date!', 'error');
            return;
        }

        const countdown = {
            id: Date.now().toString(),
            name: name,
            targetDate: targetDate.toISOString(),
            createdAt: new Date().toISOString(),
            theme: this.detectTheme(name)
        };

        this.countdowns.push(countdown);
        this.saveToStorage();
        this.render();
        
        // Clear inputs
        this.eventNameInput.value = '';
        this.eventDateInput.value = '';
        
        this.showToast('Countdown added!', 'success');
    }

    detectTheme(name) {
        const lower = name.toLowerCase();
        if (lower.includes('christmas') || lower.includes('xmas') || lower.includes('🎄')) {
            return 'christmas';
        }
        if (lower.includes('new year') || lower.includes('nye') || lower.includes('🎉')) {
            return 'newyear';
        }
        if (lower.includes('birthday') || lower.includes('bday') || lower.includes('🎂')) {
            return 'birthday';
        }
        return 'default';
    }

    deleteCountdown(id) {
        this.countdowns = this.countdowns.filter(c => c.id !== id);
        this.saveToStorage();
        this.render();
        this.showToast('Countdown deleted', 'info');
    }

    shareCountdown(id) {
        const countdown = this.countdowns.find(c => c.id === id);
        if (!countdown) return;

        const params = new URLSearchParams({
            name: countdown.name,
            date: countdown.targetDate
        });

        const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
        this.shareLinkInput.value = shareUrl;
        this.shareModal.classList.add('active');
    }

    closeModal() {
        this.shareModal.classList.remove('active');
    }

    async copyShareLink() {
        try {
            await navigator.clipboard.writeText(this.shareLinkInput.value);
            this.copyBtn.textContent = 'Copied!';
            this.copyBtn.style.background = 'var(--success)';
            setTimeout(() => {
                this.copyBtn.textContent = 'Copy';
                this.copyBtn.style.background = '';
            }, 2000);
        } catch (err) {
            this.shareLinkInput.select();
            document.execCommand('copy');
            this.showToast('Link copied to clipboard!', 'success');
        }
    }

    checkUrlParams() {
        const params = new URLSearchParams(window.location.search);
        const name = params.get('name');
        const date = params.get('date');

        if (name && date) {
            const targetDate = new Date(date);
            if (!isNaN(targetDate.getTime())) {
                const countdown = {
                    id: Date.now().toString(),
                    name: name,
                    targetDate: date,
                    createdAt: new Date().toISOString(),
                    theme: this.detectTheme(name)
                };
                this.countdowns.push(countdown);
                this.saveToStorage();
                this.render();
                
                // Clear URL params
                window.history.replaceState({}, document.title, window.location.pathname);
                this.showToast('Shared countdown added!', 'success');
            }
        }
    }

    calculateTimeRemaining(targetDate) {
        const now = new Date().getTime();
        const target = new Date(targetDate).getTime();
        const difference = target - now;

        if (difference <= 0) {
            return { completed: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
        }

        return {
            completed: false,
            days: Math.floor(difference / (1000 * 60 * 60 * 24)),
            hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
            minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
            seconds: Math.floor((difference % (1000 * 60)) / 1000)
        };
    }

    calculateProgress(createdAt, targetDate) {
        const created = new Date(createdAt).getTime();
        const target = new Date(targetDate).getTime();
        const now = new Date().getTime();
        const total = target - created;
        const elapsed = now - created;
        
        if (elapsed >= total) return 100;
        if (elapsed <= 0) return 0;
        return Math.min(100, Math.max(0, (elapsed / total) * 100));
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    render() {
        if (this.countdowns.length === 0) {
            this.grid.innerHTML = '';
            this.emptyState.classList.add('visible');
            return;
        }

        this.emptyState.classList.remove('visible');
        
        // Sort by closest date first
        const sorted = [...this.countdowns].sort((a, b) => 
            new Date(a.targetDate) - new Date(b.targetDate)
        );

        this.grid.innerHTML = sorted.map(countdown => {
            const time = this.calculateTimeRemaining(countdown.targetDate);
            const progress = this.calculateProgress(countdown.createdAt, countdown.targetDate);
            const themeClass = countdown.theme !== 'default' ? countdown.theme : '';

            if (time.completed) {
                return `
                    <div class="countdown-card completed ${themeClass}" data-id="${countdown.id}">
                        <div class="card-header">
                            <div>
                                <h3 class="card-title">${this.escapeHtml(countdown.name)}</h3>
                                <div class="card-date">${this.formatDate(countdown.targetDate)}</div>
                            </div>
                            <div class="card-actions">
                                <button class="icon-btn delete" data-action="delete" data-id="${countdown.id}" title="Delete">🗑️</button>
                            </div>
                        </div>
                        <div class="completed-message">🎉 The event has arrived! 🎉</div>
                    </div>
                `;
            }

            return `
                <div class="countdown-card ${themeClass}" data-id="${countdown.id}">
                    <div class="card-header">
                        <div>
                            <h3 class="card-title">${this.escapeHtml(countdown.name)}</h3>
                            <div class="card-date">${this.formatDate(countdown.targetDate)}</div>
                        </div>
                        <div class="card-actions">
                            <button class="icon-btn" data-action="share" data-id="${countdown.id}" title="Share">🔗</button>
                            <button class="icon-btn delete" data-action="delete" data-id="${countdown.id}" title="Delete">🗑️</button>
                        </div>
                    </div>
                    <div class="timer-display">
                        <div class="time-unit">
                            <div class="time-value" data-days="${countdown.id}">${String(time.days).padStart(2, '0')}</div>
                            <div class="time-label">Days</div>
                        </div>
                        <div class="time-unit">
                            <div class="time-value" data-hours="${countdown.id}">${String(time.hours).padStart(2, '0')}</div>
                            <div class="time-label">Hours</div>
                        </div>
                        <div class="time-unit">
                            <div class="time-value" data-minutes="${countdown.id}">${String(time.minutes).padStart(2, '0')}</div>
                            <div class="time-label">Minutes</div>
                        </div>
                        <div class="time-unit">
                            <div class="time-value" data-seconds="${countdown.id}">${String(time.seconds).padStart(2, '0')}</div>
                            <div class="time-label">Seconds</div>
                        </div>
                    </div>
                    <div class="progress-container">
                        <div class="progress-label">
                            <span>Progress</span>
                            <span>${Math.round(progress)}%</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        // Re-bind card actions
        this.grid.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.target.dataset.action;
                const id = e.target.dataset.id;
                if (action === 'delete') this.deleteCountdown(id);
                if (action === 'share') this.shareCountdown(id);
            });
        });
    }

    updateTimers() {
        this.countdowns.forEach(countdown => {
            const time = this.calculateTimeRemaining(countdown.targetDate);
            
            if (time.completed) {
                // Check if we need to re-render for completed state
                const card = this.grid.querySelector(`[data-id="${countdown.id}"]`);
                if (card && !card.classList.contains('completed')) {
                    this.render();
                }
                return;
            }

            const daysEl = this.grid.querySelector(`[data-days="${countdown.id}"]`);
            const hoursEl = this.grid.querySelector(`[data-hours="${countdown.id}"]`);
            const minutesEl = this.grid.querySelector(`[data-minutes="${countdown.id}"]`);
            const secondsEl = this.grid.querySelector(`[data-seconds="${countdown.id}"]`);

            if (daysEl) daysEl.textContent = String(time.days).padStart(2, '0');
            if (hoursEl) hoursEl.textContent = String(time.hours).padStart(2, '0');
            if (minutesEl) minutesEl.textContent = String(time.minutes).padStart(2, '0');
            if (secondsEl) secondsEl.textContent = String(time.seconds).padStart(2, '0');
        });
    }

    startTimer() {
        setInterval(() => this.updateTimers(), 1000);
    }

    saveToStorage() {
        try {
            localStorage.setItem('daysuntil_countdowns', JSON.stringify(this.countdowns));
        } catch (e) {
            console.warn('Could not save to localStorage');
        }
    }

    loadFromStorage() {
        try {
            const saved = localStorage.getItem('daysuntil_countdowns');
            if (saved) {
                this.countdowns = JSON.parse(saved);
            }
        } catch (e) {
            console.warn('Could not load from localStorage');
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showToast(message, type = 'info') {
        // Simple toast notification
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            bottom: 2rem;
            left: 50%;
            transform: translateX(-50%);
            padding: 1rem 2rem;
            border-radius: 12px;
            background: ${type === 'error' ? '#f5576c' : type === 'success' ? '#00d9a3' : '#667eea'};
            color: white;
            font-weight: 500;
            z-index: 10000;
            animation: fadeInUp 0.3s ease;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        `;
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'fadeIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new DaysUntil();
});
