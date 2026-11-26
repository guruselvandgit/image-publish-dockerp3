
const API = "http://localhost:5000";

const form = document.getElementById("uploadForm");
const titleInput = document.getElementById("title");
const imageInput = document.getElementById("image");
const gallery = document.getElementById("gallery");
const message = document.getElementById("message");

// Load uploaded images
async function loadImages() {
    try {
        const response = await fetch(`${API}/api/images`);

        if (!response.ok) {
            throw new Error("Unable to load images");
        }

        const images = await response.json();

        gallery.innerHTML = "";

        images.forEach((image) => {
            const card = document.createElement("div");
            card.className = "card";

            const img = document.createElement("img");
            img.src = `${API}${image.url}`;
            img.alt = image.title;

            const heading = document.createElement("h3");
            heading.textContent = image.title;

            card.appendChild(img);
            card.appendChild(heading);

            gallery.appendChild(card);
        });

    } catch (error) {
        message.textContent = error.message;
    }
}

// Upload image
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData();

    formData.append("title", titleInput.value);
    formData.append("image", imageInput.files[0]);

    try {
        message.textContent = "Uploading...";

        const response = await fetch(`${API}/api/upload`, {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Upload failed");
        }

        message.textContent = "Image uploaded successfully!";

        form.reset();

        await loadImages();

    } catch (error) {
        message.textContent = error.message;
    }
});

// Display images when website opens
loadImages();
