const API_URL = "https://6874ce63dd06792b9c954fc7.mockapi.io/api/v1/users";
const USERS_PER_PAGE = 10;

let state = {
    allUsers: [],
    filteredUsers: [],
    currentPage: 1,
    charts: {}
};

function get(url) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("GET", url);
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve(JSON.parse(xhr.response));
            } else {
                reject(new Error(xhr.statusText));
            }
        };
        xhr.onerror = () => reject(new Error("Network Error"));
        xhr.send();
    });
}

async function initializeApp() {
    try {
        const data = await get(API_URL);
        state.allUsers = data;
        state.filteredUsers = [...data];
        renderUI();
    } catch (error) {
        console.error("Initialization failed:", error);
    }
}

function renderUI() {
    const isDashboard = document.getElementById("userCount") || document.getElementById("registrationChart");
    const isDirectory = document.getElementById("tableBody");

    if (isDashboard) renderDashboard();
    if (isDirectory) renderTable();
}

function renderDashboard() {
    const { allUsers } = state;
    const countDisplay = document.getElementById("totalUsers") || document.getElementById("userCount");
    if (countDisplay) countDisplay.innerText = allUsers.length;

    const registrationData = allUsers.reduce((acc, user) => {
        if (user.createdAt && typeof user.createdAt === 'string') {
            const date = user.createdAt.split("T")[0];
            acc[date] = (acc[date] || 0) + 1;
        }
        return acc;
    }, {});

    setupChart("registrationChart", "bar", {
        labels: Object.keys(registrationData),
        datasets: [{
            label: "Daily Registrations",
            data: Object.values(registrationData),
            backgroundColor: "rgba(54, 162, 235, 0.7)"
        }]
    });

    const avatars = allUsers.filter(u => u.avatar).length;
    setupChart("avatarChart", "pie", {
        labels: ["With Avatar", "No Avatar"],
        datasets: [{
            data: [avatars, allUsers.length - avatars],
            backgroundColor: ["#4bc0c0", "#ff6384"]
        }]
    });

    const recentList = document.getElementById("recentUsersList");
    if (recentList) {
        const latest = [...allUsers]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);

        recentList.innerHTML = latest.map(user => `
            <li>${user.name} - ${new Date(user.createdAt).toLocaleDateString()}</li>
        `).join("");
    }
}

function setupChart(canvasId, type, data) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    if (state.charts[canvasId]) state.charts[canvasId].destroy();
    state.charts[canvasId] = new Chart(canvas.getContext("2d"), { type, data });
}

function renderTable() {
    const tableBody = document.getElementById("tableBody");
    if (!tableBody) return;

    const start = (state.currentPage - 1) * USERS_PER_PAGE;
    const end = start + USERS_PER_PAGE;
    const pageData = state.filteredUsers.slice(start, end);

    tableBody.innerHTML = pageData.map(user => `
        <tr onclick="viewUserDetails('${user.id}')" style="cursor:pointer">
            <td>${user.name || "Anonymous"}</td>
            <td>${user.email || "N/A"}</td>
            <td>${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "Pending"}</td>
        </tr>
    `).join("");

    renderPagination();
}

window.viewUserDetails = (id) => {
    const user = state.allUsers.find(u => u.id === id);
    if (user) alert(`User Details:\nName: ${user.name}\nEmail: ${user.email}\nJoined: ${new Date(user.createdAt).toLocaleString()}`);
};

function renderPagination() {
    const container = document.getElementById("pageButtons");
    if (!container) return;

    const totalPages = Math.ceil(state.filteredUsers.length / USERS_PER_PAGE);
    let buttons = "";

    for (let i = 1; i <= totalPages; i++) {
        const activeClass = i === state.currentPage ? "active" : "";
        buttons += `<button class="${activeClass}" onclick="handlePageChange(${i})">${i}</button>`;
    }
    container.innerHTML = buttons;
}

window.handlePageChange = (page) => {
    state.currentPage = page;
    renderTable();
};

document.addEventListener("input", (e) => {
    if (e.target.id === "searchBox") {
        const query = e.target.value.toLowerCase();
        state.filteredUsers = state.allUsers.filter(u =>
            (u.name?.toLowerCase().includes(query)) ||
            (u.email?.toLowerCase().includes(query))
        );
        state.currentPage = 1;
        renderTable();
    }
});

document.addEventListener("change", (e) => {
    if (e.target.id === "sortSelect") {
        const criteria = e.target.value;
        state.filteredUsers.sort((a, b) => {
            if (criteria === "name") return (a.name || "").localeCompare(b.name || "");
            if (criteria === "date") return new Date(b.createdAt) - new Date(a.createdAt);
            return 0;
        });
        renderTable();
    }
});

initializeApp();