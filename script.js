
// Dynamically load page content and handle tab switching
function loadPage(page, tabIndex) {
    fetch(page)
        .then(response => response.text())
        .then(html => {
            document.getElementById('page-content').innerHTML = html;
            const screen = document.querySelector('#page-content .screen');
            if (screen) screen.classList.add('active');
            setActiveTab(tabIndex);
            // Re-apply severity option click listeners if present
            setTimeout(() => {
                document.querySelectorAll('.severity-option').forEach(option => {
                    option.addEventListener('click', function() {
                        document.querySelectorAll('.severity-option').forEach(opt => {
                            opt.classList.remove('selected');
                        });
                        this.classList.add('selected');
                    });
                });
            }, 0);
        });
}

function setActiveTab(index) {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach((tab, i) => {
        tab.classList.toggle('active', i === index);
    });
}

document.addEventListener('DOMContentLoaded', function() {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', function() {
            const page = tab.getAttribute('data-page');
            loadPage(page, i);
        });
    });
    // Load the first page by default
    if (tabs.length > 0) {
        loadPage(tabs[0].getAttribute('data-page'), 0);
    }
});
