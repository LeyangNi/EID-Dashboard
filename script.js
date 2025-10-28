import { BACKEND_URL } from './config.js';

function loadPage(page, tabIndex) {
    fetch(page)
        .then(response => response.text())
        .then(html => {
            document.getElementById('page-content').innerHTML = html;
            const screen = document.querySelector('#page-content .screen');
            if (screen) screen.classList.add('active');
            setActiveTab(tabIndex);

            // Attach upload image event listener after loading the page
            const imageInput = document.getElementById('image-input');
            if (imageInput) {
                imageInput.addEventListener('change', function(e) {
                    const file = e.target.files[0];
                    if (!file) return;

                    // Show image preview
                    const preview = document.getElementById('preview-img');
                    if (preview) {
                        preview.src = URL.createObjectURL(file);
                        preview.style.display = 'block';
                    }

                    const formData = new FormData();
                    formData.append('image', file);

                    fetch(`${BACKEND_URL}/upload`, {
                        method: 'POST',
                        body: formData
                    })
                    .then(res => res.json())
                    .then(data => {
                        document.getElementById('upload-status').textContent = 'Upload successful!';
                        document.getElementById('prediction-result').textContent =
                            `Predicted class: ${data.predicted_class}, Probability: ${data.probability.toFixed(3)}`;
                    })
                    .catch(err => {
                        document.getElementById('upload-status').textContent = 'Upload failed!';
                    });
                });
            }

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
            console.log('Tab clicked:', tab);
            const page = tab.getAttribute('data-page');
            loadPage(page, i);
        });
    });
    // Load the first page by default
    if (tabs.length > 0) {
        loadPage(tabs[0].getAttribute('data-page'), 0);
    }
});

document.addEventListener('click', function(e) {
    if (e.target && e.target.id === 'browse-btn') {
        document.getElementById('image-input').click();
    }
});

// upload image
document.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Show image preview
    const preview = document.getElementById('preview-img');
    if (preview) {
        preview.src = URL.createObjectURL(file);
        preview.style.display = 'block';
    }

    const formData = new FormData();
    formData.append('image', file);

    // backend API endpoint
    fetch(`${BACKEND_URL}/upload`, {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        document.getElementById('upload-status').textContent = 'Upload successful!';
        document.getElementById('prediction-result').textContent =
            `Predicted class: ${data.predicted_class}, Probability: ${data.probability.toFixed(3)}`;
    })
    .catch(err => {
        document.getElementById('upload-status').textContent = 'Upload failed!';
    });
});