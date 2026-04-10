class BedwettingApp {
    constructor() {
        this.records = JSON.parse(localStorage.getItem('bw_records_v2')) || {};
        this.profiles = JSON.parse(localStorage.getItem('bw_profiles_v2')) || [];
        this.currentChildId = parseInt(localStorage.getItem('bw_current_id')) || 0;
        this.currentDate = new Date();
        this.selectedDateKey = null;

        this.init();
    }

    init() {
        if (this.profiles.length > 0) {
            this.showCalendar();
        } else {
            this.showSetup();
        }
        this.renderTabs();
        this.renderCalendar();
    }

    showSetup() {
        document.getElementById('setup-section').classList.remove('hidden');
        document.getElementById('calendar-section').classList.add('hidden');
        document.getElementById('stats-section').classList.add('hidden');
        document.getElementById('profile-display').classList.add('hidden');
    }

    showCalendar() {
        document.getElementById('setup-section').classList.add('hidden');
        document.getElementById('calendar-section').classList.remove('hidden');
        document.getElementById('stats-section').classList.remove('hidden');
        document.getElementById('profile-display').classList.remove('hidden');
        this.updateProfileDisplay();
    }

    updateProfileDisplay() {
        const child = this.profiles[this.currentChildId];
        if (child) {
            document.getElementById('display-name').textContent = child.name;
        }
    }

    editProfiles() {
        if (this.profiles.length > 0) {
            document.getElementById('child-name-0').value = this.profiles[0].name;
            document.getElementById('child-gender-0').value = this.profiles[0].gender;
            document.getElementById('child-name-1').value = this.profiles[1].name;
            document.getElementById('child-gender-1').value = this.profiles[1].gender;
        }
        this.showSetup();
    }

    saveProfiles() {
        const p1Name = document.getElementById('child-name-0').value;
        const p2Name = document.getElementById('child-name-1').value;

        if (!p1Name || !p2Name) {
            alert('請輸入兩位小朋友的名字喔！');
            return;
        }

        this.profiles = [
            { id: 0, name: p1Name, gender: document.getElementById('child-gender-0').value },
            { id: 1, name: p2Name, gender: document.getElementById('child-gender-1').value }
        ];

        localStorage.setItem('bw_profiles_v2', JSON.stringify(this.profiles));
        this.showCalendar();
        this.renderTabs();
    }

    saveMonthlyGoal() {
        const goal = parseInt(document.getElementById('monthly-goal-input').value) || 0;
        const monthKey = `${this.currentDate.getFullYear()}-${this.currentDate.getMonth() + 1}`;
        
        if (!this.records.goals) this.records.goals = {};
        this.records.goals[monthKey] = goal;
        
        localStorage.setItem('bw_records_v2', JSON.stringify(this.records));
        this.updateStats();
    }

    renderTabs() {
        const tabContainer = document.getElementById('child-tabs');
        if (this.profiles.length === 0) return;

        tabContainer.innerHTML = '';
        this.profiles.forEach((child, index) => {
            const tab = document.createElement('div');
            tab.className = `child-tab ${child.gender} ${index === this.currentChildId ? 'active' : ''}`;
            tab.textContent = child.name;
            tab.onclick = () => this.switchChild(index);
            tabContainer.appendChild(tab);
        });
    }

    switchChild(id) {
        this.currentChildId = id;
        localStorage.setItem('bw_current_id', id);
        this.renderTabs();
        this.updateProfileDisplay();
        this.renderCalendar();
    }

    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const monthKey = `${year}-${month + 1}`;
        
        document.getElementById('current-month').textContent = `${year}年 ${month + 1}月`;
        
        // Load monthly goal into input
        const monthlyGoal = (this.records.goals && this.records.goals[monthKey]) || 50;
        document.getElementById('monthly-goal-input').value = monthlyGoal;
        
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        const grid = document.getElementById('calendar-grid');
        grid.innerHTML = '';

        // Add weekdays
        const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
        weekdays.forEach(day => {
            const div = document.createElement('div');
            div.className = 'weekday';
            div.textContent = day;
            grid.appendChild(div);
        });

        // Add empty slots
        for (let i = 0; i < firstDay; i++) {
            const div = document.createElement('div');
            grid.appendChild(div);
        }

        // Add days
        const childRecords = this.records[this.currentChildId] || {};
        const today = new Date();
        for (let d = 1; d <= daysInMonth; d++) {
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const div = document.createElement('div');
            div.className = 'day';
            if (today.getFullYear() === year && today.getMonth() === month && today.getDate() === d) {
                div.classList.add('today');
            }

            const record = childRecords[dateKey];
            div.innerHTML = `<span>${d}</span>`;
            
            if (record) {
                div.classList.add('recorded');
                const icon = this.getIcon(record.type);
                div.innerHTML += `<div class="day-status-icon">${icon}</div>`;
            }

            div.onclick = () => this.openModal(dateKey);
            grid.appendChild(div);
        }

        this.updateStats();
    }

    getIcon(type) {
        const icons = { 1: '🌟', 2: '☁️', 3: '🌙', 4: '💧' };
        return icons[type] || '';
    }

    changeMonth(delta) {
        this.currentDate.setMonth(this.currentDate.getMonth() + delta);
        this.renderCalendar();
    }

    openModal(dateKey) {
        this.selectedDateKey = dateKey;
        document.getElementById('modal-overlay').style.display = 'flex';
    }

    closeModal() {
        document.getElementById('modal-overlay').style.display = 'none';
    }

    recordStatus(type) {
        const scores = { 1: 4, 2: 3, 3: 1, 4: 0 };
        if (!this.records[this.currentChildId]) this.records[this.currentChildId] = {};
        
        this.records[this.currentChildId][this.selectedDateKey] = {
            type: type,
            score: scores[type],
            isDry: (type === 1 || type === 3)
        };
        
        localStorage.setItem('bw_records_v2', JSON.stringify(this.records));
        this.closeModal();
        this.renderCalendar();
        this.checkStreak();
    }

    deleteRecord() {
        if (this.records[this.currentChildId] && this.records[this.currentChildId][this.selectedDateKey]) {
            delete this.records[this.currentChildId][this.selectedDateKey];
            localStorage.setItem('bw_records_v2', JSON.stringify(this.records));
        }
        this.closeModal();
        this.renderCalendar();
    }

    updateStats() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth() + 1;
        const monthKey = `${year}-${month}`;
        const container = document.getElementById('comparison-container');
        container.innerHTML = '';

        const monthlyGoal = (this.records.goals && this.records.goals[monthKey]) || 50;

        // Pre-calculate all stats to find leader
        const allStats = this.profiles.map(profile => {
            const childRecords = this.records[profile.id] || {};
            let total = 0;
            let daysRecords = [];
            const daysInMonth = new Date(year, month, 0).getDate();
            for(let d=1; d<=daysInMonth; d++) {
                const dKey = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                if (childRecords[dKey]) {
                    total += childRecords[dKey].score;
                    daysRecords.push(childRecords[dKey].isDry);
                } else {
                    daysRecords.push(null);
                }
            }
            let maxStreak = 0;
            let currentMonthStreak = 0;
            daysRecords.forEach(isDry => {
                if (isDry === true) {
                    currentMonthStreak++;
                    maxStreak = Math.max(maxStreak, currentMonthStreak);
                } else {
                    currentMonthStreak = 0;
                }
            });
            let overallStreak = 0;
            const sortedDates = Object.keys(childRecords).sort().reverse();
            for (let date of sortedDates) {
                if (childRecords[date].isDry) {
                    overallStreak++;
                } else {
                    break;
                }
            }
            const toGoal = monthlyGoal - total;
            return { id: profile.id, total, maxStreak, overallStreak, gender: profile.gender, name: profile.name, goal: monthlyGoal, toGoal };
        });

        const maxTotal = Math.max(...allStats.map(s => s.total));
        const hasLeader = maxTotal > 0 && allStats.filter(s => s.total === maxTotal).length === 1;

        allStats.forEach((stat, idx) => {
            const isLeader = hasLeader && stat.total === maxTotal;
            const card = document.createElement('div');
            card.className = `child-stat-card ${stat.gender} ${stat.id === this.currentChildId ? 'active-child' : ''} ${isLeader ? 'is-leader' : ''}`;
            card.style.position = 'relative';

            card.innerHTML = `
                ${isLeader ? '<div class="leader-badge">👑 領先中</div>' : ''}
                <div class="avatar-wrapper">
                    <div class="avatar-img ${stat.gender}"></div>
                </div>
                <h4>${stat.name}</h4>
                <div class="stat-row">
                    <div class="stat-box highlight">
                        <label>本月總分</label>
                        <span class="val">${stat.total}</span>
                    </div>
                    <div class="stat-box goal-box">
                        <label>本月目標：${stat.goal}</label>
                        <span class="val" style="color: ${stat.toGoal <= 0 ? '#4CAF50' : '#4a4a4a'}">
                            ${stat.toGoal <= 0 ? '🚩 達成！' : '差 ' + stat.toGoal + ' 分'}
                        </span>
                    </div>
                    <div class="stat-box">
                        <label>最佳連續無尿床</label>
                        <span class="val">${stat.maxStreak} 天</span>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });
    }

    checkStreak() {
        const childRecords = this.records[this.currentChildId] || {};
        let streak = 0;
        const sortedDates = Object.keys(childRecords).sort().reverse();
        for (let date of sortedDates) {
            if (childRecords[date].isDry) {
                streak++;
            } else {
                break;
            }
        }

        if (streak > 0 && streak % 3 === 0) {
            this.showReward(streak);
        }
    }

    showReward(streak) {
        const popup = document.getElementById('reward-popup');
        popup.querySelector('p').textContent = `達成連續 ${streak} 天無尿床！`;
        popup.style.display = 'flex';
    }

    closeReward() {
        document.getElementById('reward-popup').style.display = 'none';
    }
}

const app = new BedwettingApp();
window.app = app;
