import { BACKEND_URL } from './config.js';

document.addEventListener('DOMContentLoaded', function () {
    let selectedLat = null;
    let selectedLng = null;
    let selectedFile = null; // Store the selected file

    const imageInput = document.getElementById('image-input');
    const browseBtn = document.getElementById('browse-btn');
    const preview = document.getElementById('preview-img');
    const dragText = document.querySelector('.upload-area h3');
    const orText = document.querySelector('.upload-area p');
    const uploadIcon = document.querySelector('.upload-icon');
    const formatsText = document.querySelector('.upload-area p[style*="Supported formats"]');
    const submitBtn = document.getElementById('submit-btn');

    if (browseBtn && imageInput) {
        browseBtn.addEventListener('click', function() {
            imageInput.click();
        });
    }
    if (imageInput) {
        imageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (!file) return;
            selectedFile = file; // Store file for later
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
        });
    }

    const uploadingDialog = document.getElementById('uploading-dialog');

    if (submitBtn) {
        submitBtn.addEventListener('click', function() {
            if (!selectedFile) {
                alert("Please select an image before submitting.");
                return;
            }
            // Show uploading dialog
            if (uploadingDialog) uploadingDialog.style.display = 'flex';

            const formData = new FormData();
            formData.append('image', selectedFile);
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
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}: ${text}`);
                }
                return JSON.parse(text);
            })
            .then(data => {
                sessionStorage.setItem('uploadedImg', preview.src);
                if (selectedLat !== null && selectedLng !== null) {
                    sessionStorage.setItem('uploadedLat', selectedLat);
                    sessionStorage.setItem('uploadedLng', selectedLng);
                }
                sessionStorage.setItem('saliencyMapUrl', data.saliency_map_url);
                sessionStorage.setItem('predictedClass', data.predicted_class);
                sessionStorage.setItem('predictedProb', data.probability);
                sessionStorage.setItem('imageFilePath', data.saved_path);
                // Hide uploading dialog before redirect
                if (uploadingDialog) uploadingDialog.style.display = 'none';
                window.location.href = 'annotation.html';
            })
            .catch(err => {
                // Hide uploading dialog on error
                if (uploadingDialog) uploadingDialog.style.display = 'none';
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
            } else {
                // Show waiting dialog if saliencyMapUrl is not available
                const waitDialog = document.createElement('div');
                waitDialog.style.position = 'fixed';
                waitDialog.style.top = 0;
                waitDialog.style.left = 0;
                waitDialog.style.width = '100vw';
                waitDialog.style.height = '100vh';
                waitDialog.style.background = 'rgba(0,0,0,0.5)';
                waitDialog.style.display = 'flex';
                waitDialog.style.alignItems = 'center';
                waitDialog.style.justifyContent = 'center';
                waitDialog.style.zIndex = 9999;
                waitDialog.innerHTML = `
                    <div style="background:#fff; padding:32px 48px; border-radius:8px; font-size:1.3rem; color:#333; box-shadow:0 2px 16px rgba(0,0,0,0.2);">
                        Saliency map is being generated. Please wait...
                    </div>
                `;
                document.body.appendChild(waitDialog);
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

        if (annotationPanel) {
            let selectedDsLabel = null;
            const severityOptions = document.querySelectorAll('.severity-option');
            const dsLabels = ['DS0', 'DS1', 'DS2', 'DS3'];
    
            severityOptions.forEach((option, idx) => {
                option.addEventListener('click', () => {
                    severityOptions.forEach(o => o.classList.remove('selected'));
                    option.classList.add('selected');
    
                    const fromDataAttr = option.dataset.label;
                    selectedDsLabel = fromDataAttr || dsLabels[idx];
                });
            });
    
            const confirmBtn = document.querySelector('.btn-primary');
    
            if (confirmBtn) {
                confirmBtn.addEventListener('click', async () => {
                    if (!selectedDsLabel) {
                        alert('Please select a damage level before submitting.');
                        return;
                    }
    
                    const latitude = sessionStorage.getItem('uploadedLat');
                    const longitude = sessionStorage.getItem('uploadedLng');
                    const imagePath = sessionStorage.getItem('imageFilePath');
                    const predictedClassIdx = sessionStorage.getItem('predictedClass');
    
                    let modelDsLabel = null;
                    if (predictedClassIdx !== null) {
                        const idx = Number(predictedClassIdx);
                        modelDsLabel = dsLabels[idx] ?? null;
                    }
    
                    const body = {
                        classification: selectedDsLabel,
                        model_classification: modelDsLabel, 
                        latitude: latitude ? Number(latitude) : null,
                        longitude: longitude ? Number(longitude) : null,
                        timestamp: new Date().toISOString(),
                        image_path: imagePath || ''
                    };
    
                    try {
                        const res = await fetch(`${BACKEND_URL}/submit-annotation`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify(body)
                        });
    
                        if (!res.ok) {
                            const text = await res.text();
                            throw new Error(`HTTP ${res.status}: ${text}`);
                        }
                        window.location.href = 'home.html';
                        alert('Annotation submitted successfully!');
                    } catch (err) {
                        console.error(err);
                        alert(`Failed to submit annotation: ${err.message}`);
                    }
                });
            }
        }
    }
});