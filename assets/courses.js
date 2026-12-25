// 수강 과목 페이지. 배운 내용이 있는 과목은 마우스를 올리면 설명이 떠오르고(CSS), 누르면 그 자리에 펼쳐진 채로 고정된다.
document.querySelectorAll(".course-row").forEach((row) => {
  row.addEventListener("click", () => {
    const open = row.getAttribute("aria-expanded") !== "true";
    row.setAttribute("aria-expanded", open);
    row.parentElement.classList.toggle("pinned", open);
  });
});
