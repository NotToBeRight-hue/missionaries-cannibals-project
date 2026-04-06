# app.py - Flask backend for Missionaries and Cannibals

from flask import Flask, render_template, request, jsonify
from solver import bfs_solve, format_solution

app = Flask(__name__)


@app.route("/")
def index():
    """Serve the main HTML page."""
    return render_template("index.html")


@app.route("/solve", methods=["POST"])
def solve():
    """
    POST route: receives missionaries and cannibals count,
    runs BFS solver, returns formatted solution as JSON.
    """
    data = request.get_json(silent=True)  # silent=True prevents 400 on bad Content-Type

    # Guard: body missing or not valid JSON
    if not data or not isinstance(data, dict):
        return jsonify({"error": "Invalid request. Send JSON with 'missionaries' and 'cannibals'."}), 400

    try:
        total_m = int(data.get("missionaries", 3))
        total_c = int(data.get("cannibals", 3))
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid input. Please enter valid numbers."}), 400

    # Input validation
    if total_m < 1 or total_c < 1:
        return jsonify({"error": "At least 1 missionary and 1 cannibal required."}), 400
    if total_m > 10 or total_c > 10:
        return jsonify({"error": "Maximum 10 missionaries and 10 cannibals allowed."}), 400

    # Run BFS
    path = bfs_solve(total_m, total_c)

    if path is None:
        return jsonify({"error": "No solution found for this configuration."}), 200

    solution = format_solution(path, total_m, total_c)
    return jsonify({"success": True, "solution": solution})


if __name__ == "__main__":
    app.run(debug=True)
