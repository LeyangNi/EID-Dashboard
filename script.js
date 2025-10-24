function showScreen(index) {
    const tabs = document.querySelectorAll('.tab');
    const screens = document.querySelectorAll('.screen');
    
    tabs.forEach((tab, i) => {
        tab.classList.toggle('active', i === index);
    });
    
    screens.forEach((screen, i) => {
        screen.classList.toggle('active', i === index);
    });
}

// Add interaction to severity options
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.severity-option').forEach(option => {
        option.addEventListener('click', function() {
            document.querySelectorAll('.severity-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            this.classList.add('selected');
        });
    });
});
