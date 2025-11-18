import { BACKEND_URL } from './config.js';

document.addEventListener('DOMContentLoaded', function () {
    let selectedLat = null;
    let selectedLng = null;

    const imageInput = document.getElementById('image-input');
    const browseBtn = document.getElementById('browse-btn');
    const preview = document.getElementById('preview-img');
    const dragText = document.querySelector('.upload-area h3');
    const orText = document.querySelector('.upload-area p');
    const uploadIcon = document.querySelector('.upload-icon');
    const formatsText = document.querySelector('.upload-area p[style*="Supported formats"]');
    if (browseBtn && imageInput) {
        browseBtn.addEventListener('click', function() {
            imageInput.click();
        });
    }
    if (imageInput) {
        imageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (!file) return;
            // Show preview and center it
            preview.src = URL.createObjectURL(file);
            preview.style.display = 'block';
            preview.style.margin = '32px auto';
            preview.style.textAlign = 'center';
            // Hide upload controls and extra info
            if (dragText) dragText.style.display = 'none';
            if (orText) orText.style.display = 'none';
            if (uploadIcon) uploadIcon.style.display = 'none';
            if (formatsText) formatsText.style.display = 'none';
            imageInput.style.display = 'none';
            browseBtn.style.display = 'none';
            const formData = new FormData();
            formData.append('image', file);
            // Add GPS coordinates if available
            if (selectedLat !== null && selectedLng !== null) {
                formData.append('latitude', selectedLat);
                formData.append('longitude', selectedLng);
            }
            fetch(`${BACKEND_URL}/upload`, {
                method: 'POST',
                body: formData
            })
            .then(async (res) => {
                const text = await res.text();
                console.log('Raw response:', res.status, text);
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}: ${text}`);
                }
                return JSON.parse(text);
            })
            .then(data => {
                console.log('Parsed JSON:', data);
                imageUploaded = true;
                sessionStorage.setItem('uploadedImg', preview.src);
                if (selectedLat !== null && selectedLng !== null) {
                    sessionStorage.setItem('uploadedLat', selectedLat);
                    sessionStorage.setItem('uploadedLng', selectedLng);
                }
                sessionStorage.setItem('saliencyMapUrl', data.saliency_map_url);
                sessionStorage.setItem('predictedClass', data.predicted_class);
                sessionStorage.setItem('predictedProb', data.probability);
                window.location.href = 'annotation.html';
            })
            .catch(err => {
                console.error('Upload error:', err);
                alert(`Upload failed: ${err.message}`);
            });
        });
    }

    // GPS modal logic for upload.html
    const addGpsBtn = document.getElementById('add-gps-btn');
    const gpsModal = document.getElementById('gps-modal');
    const closeGpsModal = document.getElementById('close-gps-modal');
    let leafletMap = null;
    let imageUploaded = false;

    if (addGpsBtn && gpsModal && closeGpsModal) {
        addGpsBtn.onclick = function() {
            gpsModal.style.display = 'flex';
            setTimeout(() => {
                const mapDiv = document.getElementById('leaflet-map');
                mapDiv.innerHTML = ""; // Clear previous map tiles

                // Remove previous map instance if exists
                if (leafletMap) {
                    leafletMap.remove();
                    leafletMap = null;
                }

                // Create a new map instance
                leafletMap = L.map('leaflet-map').setView([0, 0], 2);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap contributors'
                }).addTo(leafletMap);
                leafletMap.on('click', function(e) {
                    selectedLat = e.latlng.lat;
                    selectedLng = e.latlng.lng;
                    gpsModal.style.display = 'none';
                    sessionStorage.setItem('uploadedLat', selectedLat);
                    sessionStorage.setItem('uploadedLng', selectedLng);
                    if (imageUploaded) {
                        window.location.href = 'annotation.html';
                    }
                });
            }, 100); // Wait for modal to render
        };
        closeGpsModal.onclick = function() {
            gpsModal.style.display = 'none';
        };
    }

    // Annotation page logic
    const imgContainer = document.getElementById('uploaded-img-container');
    if (imgContainer) {
        const uploadedImg = sessionStorage.getItem('uploadedImg');
        const uploadedLat = sessionStorage.getItem('uploadedLat');
        const uploadedLng = sessionStorage.getItem('uploadedLng');
        const saliencyMapUrl = sessionStorage.getItem('saliencyMapUrl');
        if (uploadedImg) {
            imgContainer.innerHTML = `
                <div class="img-wrapper">
                    <img src="${uploadedImg}" />
                </div>
            `;
            if (uploadedLat && uploadedLng) {
                const latNum = Number(uploadedLat);
                const lngNum = Number(uploadedLng);
                const latDir = latNum >= 0 ? 'N' : 'S';
                const lngDir = lngNum >= 0 ? 'E' : 'W';
                imgContainer.innerHTML += `
                    <p style="text-align:center; margin-top:12px; color:#fff; font-size:1.1rem;">
                        GPS: ${Math.abs(latNum).toFixed(5)}°${latDir}, ${Math.abs(lngNum).toFixed(5)}°${lngDir}
                    </p>
                `;
            }
            if (saliencyMapUrl) {
                imgContainer.innerHTML += `
                    <div style="margin-top:24px;">
                        <h3 style="color:#fff; text-align:center;">Saliency Map</h3>
                        <img src="${saliencyMapUrl}" style="max-width:300px; display:block; margin:0 auto; border-radius:8px;" />
                    </div>
                `;
            }
        }
    }

    const predictedClass = sessionStorage.getItem('predictedClass');
    const predictedProb = sessionStorage.getItem('predictedProb');
    const annotationPanel = document.querySelector('.annotation-panel');

    if (annotationPanel && predictedClass && predictedProb) {
        // You can map class index to label if needed
        const classLabels = [
            "Irrelevant/Non-informative",
            "No Damage",
            "Mild Damage",
            "Severe Damage"
        ];
        annotationPanel.insertAdjacentHTML('afterbegin', `
            <div class="model-prediction" style="margin-bottom:16px; text-align:center;">
                <h3 style="color:#fff; margin-bottom:4px;">Model Prediction</h3>
                <div style="font-size:1.1rem; color:#fff;">
                    ${classLabels[Number(predictedClass)]}<br>
                    Confidence: ${(Number(predictedProb) * 100).toFixed(1)}%
                </div>
            </div>
        `);
    }
});