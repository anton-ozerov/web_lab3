const board_el = document.getElementById("board");
const tiles_layer = document.getElementById("tiles_layer");
const score_el = document.getElementById("score");
const best_score_el = document.getElementById("best_score");
const btn_undo = document.getElementById("btn_undo");
const btn_restart = document.getElementById("btn_restart");
const btn_leaderboard = document.getElementById("btn_leaderboard");
const end_panel = document.getElementById("end_panel");
const end_message = document.getElementById("end_message");
const save_row = document.getElementById("save_row");
const player_name = document.getElementById("player_name");
const save_score = document.getElementById("save_score");
const restart_from_end = document.getElementById("restart_from_end");
const leader_modal = document.getElementById("leader_modal");
const close_leader = document.getElementById("close_leader");
const leader_table_body = document.querySelector("#leader_table tbody");
const mobile_pad = document.getElementById("mobile_pad");

const tile_colors = {
	2: { bg: "rgb(238, 228, 218)", color: "rgb(119, 110, 101)" },
	4: { bg: "rgb(237, 224, 200)", color: "rgb(119, 110, 101)" },
	8: { bg: "rgb(242, 177, 121)", color: "rgb(249, 246, 242)" },
	16: { bg: "rgb(245, 149, 99)", color: "rgb(249, 246, 242)" },
	32: { bg: "rgb(246, 124, 95)", color: "rgb(249, 246, 242)" },
	64: { bg: "rgb(246, 94, 59)", color: "rgb(249, 246, 242)" },
	128: { bg: "rgb(237, 207, 114)", color: "rgb(249, 246, 242)" },
	256: { bg: "rgb(237, 204, 97)", color: "rgb(249, 246, 242)" },
	512: { bg: "rgb(237, 200, 80)", color: "rgb(249, 246, 242)" },
	1024: { bg: "rgb(237, 197, 63)", color: "rgb(249, 246, 242)" },
	2048: { bg: "rgb(237, 194, 46)", color: "rgb(249, 246, 242)" },
};

function get_tile_style(val) {
	if (tile_colors[val]) return tile_colors[val];
	const bg = "rgb(60, 58, 50)";
	const color = "rgb(249, 246, 242)";
	return { bg, color };
}

const grid_size = 4;
let grid = [];
let score = 0;
let best_score = parseInt(localStorage.getItem("best_score")) || 0;
let game_over = false;
let history_stack = [];


function make_empty_grid() {
	grid = [];
	for (let r = 0; r < grid_size; r++) grid.push(new Array(grid_size).fill(0));
}

function shuffle_array(arr) {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
}

function place_random_tiles(count) {
	const empty = [];
	for (let r = 0; r < grid_size; r++)
		for (let c = 0; c < grid_size; c++)
			if (grid[r][c] === 0) empty.push([r, c]);
	if (!empty.length) return;
	shuffle_array(empty);
	const to_place = Math.min(count, empty.length);
	for (let i = 0; i < to_place; i++) {
		const [r, c] = empty[i];
		grid[r][c] = Math.random() < 0.85 ? 2 : 4;
	}
}

function clone_grid(src) {
	return src.map((r) => r.slice());
}

function save_game() {
	try {
		localStorage.setItem(
			"game_state",
			JSON.stringify({ grid, score, best_score, history_stack })
		);
	} catch (e) {
		console.warn("Не удалось сохранить игру в localStorage", e);
	}
}

function load_game() {
	try {
		const raw = localStorage.getItem("game_state");
		if (!raw) return false;
		const obj = JSON.parse(raw);
		if (obj && Array.isArray(obj.grid)) {
			grid = obj.grid;
			score = obj.score || 0;
			best_score = obj.best_score || best_score;
			history_stack = obj.history_stack || [];
			return true;
		}
	} catch (e) {
		console.warn("Ошибка при загрузке игры", e);
	}
	return false;
}

function update_best_score_display() {
	if (score > best_score) best_score = score;
	if (best_score_el) best_score_el.textContent = best_score;
	try {
		localStorage.setItem("best_score", String(best_score));
	} catch (e) { }
}

function clear_layer(layer) {
	while (layer && layer.firstChild) layer.removeChild(layer.firstChild);
}

function render_grid() {
	clear_layer(board_el);
	clear_layer(tiles_layer);

	const style = getComputedStyle(board_el);
	const board_width = board_el.clientWidth;
	const gap = parseInt(style.getPropertyValue("gap")) || 10;
	const padding = parseInt(style.getPropertyValue("padding-left")) || 0;
	const tile_size = (board_width - padding * 2 - gap * (grid_size - 1)) / grid_size;

	for (let i = 0; i < grid_size * grid_size; i++) {
		const cell = document.createElement("div");
		cell.className = "cell";
		cell.style.width = `${tile_size}px`;
		cell.style.height = `${tile_size}px`;
		board_el.appendChild(cell);
	}

	function set_tile_position(tile, r, c, scale = 1) {
		const x = c * (tile_size + gap);
		const y = r * (tile_size + gap);
		tile.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
	}

	for (let r = 0; r < grid_size; r++) {
		for (let c = 0; c < grid_size; c++) {
			const val = grid[r][c];
			if (!val) continue;

			const tile = document.createElement("div");
			tile.className = "tile";
			tile.textContent = val;

			const colors = get_tile_style(val);
			tile.style.background = colors.bg;
			tile.style.color = colors.color;

			tile.style.width = `${tile_size}px`;
			tile.style.height = `${tile_size}px`;
			tile.style.lineHeight = `${tile_size}px`;
			tile.style.fontSize = val < 128 ? "28px" : val < 1024 ? "24px" : "20px";
			tile.style.position = "absolute";
			tile.style.borderRadius = "6px";
			tile.style.textAlign = "center";
			tile.style.fontWeight = "bold";

			tile.style.transition = "transform 0.2s ease-in-out, background 0.2s";

			set_tile_position(tile, r, c, 0);
			tiles_layer.appendChild(tile);
			setTimeout(() => {
				set_tile_position(tile, r, c, 1);
			}, 10);
		}
	}

	// обновляем счёт
	score_el.textContent = score;
	if (score > best_score) {
		best_score = score;
		best_score_el.textContent = best_score;
		localStorage.setItem("best_score", best_score);
	}
}


function push_history() {
	history_stack.push({ grid: clone_grid(grid), score });
	if (history_stack.length > 100) history_stack.shift();
	save_game();
}

function move_left() {
	let moved = false;
	let gained = 0;
	for (let r = 0; r < grid_size; r++) {
		let row = grid[r].filter((v) => v !== 0);
		for (let i = 0; i < row.length - 1; i++) {
			if (row[i] === row[i + 1]) {
				row[i] *= 2;
				gained += row[i];
				row.splice(i + 1, 1);
			}
		}
		while (row.length < grid_size) row.push(0);
		for (let c = 0; c < grid_size; c++) {
			if (grid[r][c] !== row[c]) moved = true;
			grid[r][c] = row[c];
		}
	}
	if (moved) {
		score += gained;
		update_best_score_display();
	}
	return moved;
}

function move_right() {
	let moved = false;
	let gained = 0;
	for (let r = 0; r < grid_size; r++) {
		let row = grid[r].filter((v) => v !== 0);
		for (let i = row.length - 1; i > 0; i--) {
			if (row[i] === row[i - 1]) {
				row[i] *= 2;
				gained += row[i];
				row.splice(i - 1, 1);
				i--;
			}
		}
		while (row.length < grid_size) row.unshift(0);
		for (let c = 0; c < grid_size; c++) {
			if (grid[r][c] !== row[c]) moved = true;
			grid[r][c] = row[c];
		}
	}
	if (moved) {
		score += gained;
		update_best_score_display();
	}
	return moved;
}

function move_up() {
	let moved = false;
	let gained = 0;
	for (let c = 0; c < grid_size; c++) {
		let col = [];
		for (let r = 0; r < grid_size; r++)
			if (grid[r][c] !== 0) col.push(grid[r][c]);
		for (let i = 0; i < col.length - 1; i++) {
			if (col[i] === col[i + 1]) {
				col[i] *= 2;
				gained += col[i];
				col.splice(i + 1, 1);
			}
		}
		while (col.length < grid_size) col.push(0);
		for (let r = 0; r < grid_size; r++) {
			if (grid[r][c] !== col[r]) moved = true;
			grid[r][c] = col[r];
		}
	}
	if (moved) {
		score += gained;
		update_best_score_display();
	}
	return moved;
}

function move_down() {
	let moved = false;
	let gained = 0;
	for (let c = 0; c < grid_size; c++) {
		let col = [];
		for (let r = 0; r < grid_size; r++)
			if (grid[r][c] !== 0) col.push(grid[r][c]);
		for (let i = col.length - 1; i > 0; i--) {
			if (col[i] === col[i - 1]) {
				col[i] *= 2;
				gained += col[i];
				col.splice(i - 1, 1);
				i--;
			}
		}
		while (col.length < grid_size) col.unshift(0);
		for (let r = 0; r < grid_size; r++) {
			if (grid[r][c] !== col[r]) moved = true;
			grid[r][c] = col[r];
		}
	}
	if (moved) {
		score += gained;
		update_best_score_display();
	}
	return moved;
}

function any_moves_possible() {
	for (let r = 0; r < grid_size; r++)
		for (let c = 0; c < grid_size; c++) if (grid[r][c] === 0) return true;
	for (let r = 0; r < grid_size; r++)
		for (let c = 0; c < grid_size; c++) {
			const v = grid[r][c];
			if (r + 1 < grid_size && grid[r + 1][c] === v) return true;
			if (c + 1 < grid_size && grid[r][c + 1] === v) return true;
		}
	return false;
}

function end_game() {
	game_over = true;
	if (end_panel) end_panel.classList.remove("hidden");
	if (save_row) save_row.classList.remove("hidden");
	if (end_message)
		end_message.textContent = "Игра окончена. Вы не можете сделать ход";
}

function do_move(direction) {
	if (game_over) return;

	push_history();
	let moved = false;
	if (direction === "left") moved = move_left();
	if (direction === "right") moved = move_right();
	if (direction === "up") moved = move_up();
	if (direction === "down") moved = move_down();

	if (moved) {
		const new_tiles_count = 1;
		place_random_tiles(new_tiles_count);

		render_grid();
		save_game();

		if (!any_moves_possible()) {
			game_over = true;
			end_game();
		}
	} else {
		history_stack.pop();
	}
}

function restart_game() {
	make_empty_grid();
	score = 0;
	game_over = false;
	history_stack = [];
	const init_count = Math.floor(Math.random() * 3) + 1;
	place_random_tiles(init_count);
	render_grid();
	save_game();
	if (end_panel) end_panel.classList.add("hidden");
}

function undo_move() {
	if (game_over) return;
	const last = history_stack.pop();
	if (!last) return;
	grid = clone_grid(last.grid);
	score = last.score;
	render_grid();
	save_game();
}

function save_leaderboard_entry(name, points) {
	const raw = localStorage.getItem("leaderboard");
	let arr = raw ? JSON.parse(raw) : [];
	arr.push({ name, points, date: new Date().toISOString() });
	arr.sort((a, b) => b.points - a.points);
	arr = arr.slice(0, 10);
	localStorage.setItem("leaderboard", JSON.stringify(arr));
}
function get_leaderboard() {
	const raw = localStorage.getItem("leaderboard");
	return raw ? JSON.parse(raw) : [];
}

function render_leaderboard_table() {
	if (!leader_table_body) return;
	const arr = get_leaderboard();
	while (leader_table_body.firstChild)
		leader_table_body.removeChild(leader_table_body.firstChild);
	arr.forEach((it, idx) => {
		const tr = document.createElement("tr");
		const td1 = document.createElement("td");
		td1.textContent = String(idx + 1);
		const td2 = document.createElement("td");
		td2.textContent = it.name;
		const td3 = document.createElement("td");
		td3.textContent = it.points;
		const td4 = document.createElement("td");
		td4.textContent = new Date(it.date).toLocaleString();
		tr.appendChild(td1);
		tr.appendChild(td2);
		tr.appendChild(td3);
		tr.appendChild(td4);
		leader_table_body.appendChild(tr);
	});
}

function show_leaderboard() {
	render_leaderboard_table();
	if (leader_modal) leader_modal.classList.remove("hidden");
}


document.addEventListener("keydown", (e) => {
	if (leader_modal && !leader_modal.classList.contains("hidden")) return;
	const key = e.key;
	if (key === "ArrowLeft") do_move("left");
	if (key === "ArrowRight") do_move("right");
	if (key === "ArrowUp") do_move("up");
	if (key === "ArrowDown") do_move("down");
});

if (mobile_pad)
	mobile_pad.addEventListener("click", (e) => {
		const btn = e.target.closest("button");
		if (!btn) return;
		const dir = btn.dataset.dir;
		if (dir) do_move(dir);
	});
if (btn_restart)
	btn_restart.addEventListener("click", () => {
		restart_game();
	});
if (restart_from_end)
	restart_from_end.addEventListener("click", () => {
		restart_game();
	});
if (btn_undo)
	btn_undo.addEventListener("click", () => {
		undo_move();
	});
if (btn_leaderboard)
	btn_leaderboard.addEventListener("click", () => {
		show_leaderboard();
	});


close_leader.addEventListener("click", () => {
	if (leader_modal) {
		leader_modal.classList.add("hidden");
		try {
			close_leader.blur();
		} catch (e) { }
	}
});

if (save_score) {
	save_score.addEventListener("click", () => {
		const name = ((player_name && player_name.value) || "Anonymous").trim();
		if (!name) return;
		save_leaderboard_entry(name, score);
		if (save_row) save_row.classList.add("hidden");
		if (end_message) end_message.textContent = "Ваш рекорд сохранен.";
		render_leaderboard_table();
		if (leader_modal) leader_modal.classList.remove("hidden");
	});
}

(function init() {
	if (leader_modal) leader_modal.classList.add("hidden");
	if (end_panel) end_panel.classList.add("hidden");

	make_empty_grid();
	const ok = load_game();
	if (!ok) {
		const init_count = Math.floor(Math.random() * 3) + 1;
		place_random_tiles(init_count);
	}

	if (best_score_el) best_score_el.textContent = best_score;
	render_grid();
})();
