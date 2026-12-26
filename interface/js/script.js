function toggleMenu() {
  const menu = document.getElementById("mobileNav");
  if (menu) menu.classList.toggle("open");
}

function showSelectedFile(inputId, outputId) {
  const input = document.getElementById(inputId);
  const output = document.getElementById(outputId);
  if (!input || !output) return;

  input.addEventListener("change", () => {
    output.textContent = input.files && input.files.length
      ? input.files[0].name
      : "No file selected";
  });
}

showSelectedFile("product_image_file", "product_image_file_name");
showSelectedFile("product_video_file", "product_video_file_name");
