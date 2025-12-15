document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const clockElement = document.getElementById('live-clock');
    const dateElement = document.getElementById('live-date');
    const greetingElement = document.getElementById('greeting');
    const monthYearElement = document.querySelector('.month-year');
    const daysElement = document.querySelector('.days');
    const prevBtn = document.getElementById('prev');
    const nextBtn = document.getElementById('next');
    const themeToggle = document.querySelector('.theme-switcher'); // Selector updated
    const eventForm = document.getElementById('add-event-form');
    const eventInput = document.getElementById('event-input');
    const eventList = document.getElementById('event-list');
    const selectedDateTitle = document.getElementById('selected-date-title');

    // --- State ---
    let currentDate = new Date();
    let events = JSON.parse(localStorage.getItem('events')) || {};

    // --- Theme Logic ---
    function applyTheme(theme) {
        document.body.classList.toggle('dark-theme', theme === 'dark');
    }

    if(themeToggle) {
        themeToggle.addEventListener('click', () => {
            const isDark = document.body.classList.toggle('dark-theme');
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
        });
    }

    // --- Clock Logic ---
    function updateLiveInfo() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        
        if (clockElement) clockElement.textContent = `${hours}:${minutes}:${seconds}`;
        if (dateElement) dateElement.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

        const hr = now.getHours();
        let greet = 'Good Morning!';
        if (hr >= 12) greet = 'Good Afternoon!';
        if (hr >= 18) greet = 'Good Evening!';
        if (greetingElement) greetingElement.textContent = greet;
    }

    // --- MAIN CALENDAR FIX ---
    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        if (monthYearElement) {
            monthYearElement.textContent = `${currentDate.toLocaleDateString('en-US', { month: 'long' })} ${year}`;
        }

        // 1. महीने की पहली तारीख का दिन निकालें (0 = Sunday, 1 = Monday...)
        const firstDayIndex = new Date(year, month, 1).getDay();
        
        // 2. इस महीने के कुल दिन
        const lastDate = new Date(year, month + 1, 0).getDate();
        
        // 3. पिछले महीने के आखिरी दिन (Padding के लिए)
        const prevLastDate = new Date(year, month, 0).getDate();

        let daysHTML = "";

        // --- STEP 1: पिछले महीने के खाली दिन (Padding) ---
        // यह लूप सुनिश्‍चित करता है कि 1 तारीख सही कॉलम में आए
        for (let i = firstDayIndex; i > 0; i--) {
            daysHTML += `<li class="inactive">${prevLastDate - i + 1}</li>`;
        }

        // --- STEP 2: इस महीने के सभी दिन (1 से 31 तक) ---
        for (let i = 1; i <= lastDate; i++) {
            const isToday = i === new Date().getDate() && 
                            month === new Date().getMonth() && 
                            year === new Date().getFullYear();
            
            let classes = isToday ? 'active ' : '';
            
            const dateKey = `${year}-${month + 1}-${i}`;
            if (events[dateKey] && events[dateKey].length > 0) {
                classes += 'event-day ';
            }
            
            daysHTML += `<li class="${classes.trim()}" data-date="${dateKey}">${i}</li>`;
        }

        if (daysElement) {
            daysElement.innerHTML = daysHTML;
            addDayClickListeners();
        }
    }

    // --- Helper Functions ---
    function getActiveDateKey() {
        const activeDay = document.querySelector('.days li.active');
        if (activeDay) return activeDay.dataset.date;
        const now = new Date();
        return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    }

    // --- Navigation (Bug Fixed) ---
    // 31st Date Bug Fix: महीना बदलने से पहले तारीख को 1 पर सेट करें
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            currentDate.setDate(1); 
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            currentDate.setDate(1);
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar();
        });
    }

    // --- Event Listeners ---
    function addDayClickListeners() {
        document.querySelectorAll('.days li:not(.inactive)').forEach(day => {
            day.addEventListener('click', () => {
                document.querySelector('.days li.active')?.classList.remove('active');
                day.classList.add('active');
                displayEvents(day.dataset.date);
            });
        });
    }

    function displayEvents(dateKey) {
        if(!selectedDateTitle || !eventList) return;
        
        const dateParts = dateKey.split('-');
        const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
        selectedDateTitle.textContent = dateObj.toLocaleDateString('en-US', { weekday:'long', month: 'short', day: 'numeric' });

        eventList.innerHTML = '';
        const currentEvents = events[dateKey] || [];

        if (currentEvents.length > 0) {
            currentEvents.forEach((text, index) => {
                const div = document.createElement('div');
                div.className = 'event-item';
                div.innerHTML = `<span>${text}</span> <button class="delete-btn material-symbols-outlined" data-date="${dateKey}" data-index="${index}">delete</button>`;
                eventList.appendChild(div);
            });
        } else {
            eventList.innerHTML = `<p class="no-events">No events for this day.</p>`;
        }
    }

    // Add Event
    if(eventForm) {
        eventForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = eventInput.value.trim();
            if (!text) return;
            const key = getActiveDateKey();
            if (!events[key]) events[key] = [];
            events[key].push(text);
            localStorage.setItem('events', JSON.stringify(events));
            eventInput.value = '';
            renderCalendar();
            displayEvents(key);
        });
    }

    // Delete Event
    if(eventList) {
        eventList.addEventListener('click', (e) => {
            if (e.target.classList.contains('delete-btn')) {
                const key = e.target.dataset.date;
                const idx = e.target.dataset.idx;
                events[key].splice(idx, 1);
                if (events[key].length === 0) delete events[key];
                localStorage.setItem('events', JSON.stringify(events));
                renderCalendar();
                displayEvents(key);
            }
        });
    }

    // --- Init ---
    const savedTheme = localStorage.getItem('theme') || 'light';
    applyTheme(savedTheme);
    setInterval(updateLiveInfo, 1000);
    updateLiveInfo();
    renderCalendar();
    
    // Show events for today on load
    const today = new Date();
    displayEvents(`${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`);
});