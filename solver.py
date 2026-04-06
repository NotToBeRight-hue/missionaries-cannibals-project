# solver.py - BFS logic for Missionaries and Cannibals Problem

from collections import deque

def is_valid(state, total_m, total_c):
    """Check if a state is valid (no missionaries eaten)."""
    m_left, c_left, _ = state
    m_right = total_m - m_left
    c_right = total_c - c_left

    # Counts must be non-negative
    if m_left < 0 or c_left < 0 or m_right < 0 or c_right < 0:
        return False

    # Cannibals must not outnumber missionaries on either side (if missionaries exist)
    if m_left > 0 and c_left > m_left:
        return False
    if m_right > 0 and c_right > m_right:
        return False

    return True


def bfs_solve(total_m, total_c):
    """
    BFS solver for the Missionaries and Cannibals problem.
    State: (missionaries_left, cannibals_left, boat_side)
    boat_side: 0 = left, 1 = right
    Returns: list of states (path), or None if no solution.
    """
    start = (total_m, total_c, 0)  # All on left side, boat on left
    goal = (0, 0, 1)               # All on right side, boat on right

    queue = deque()
    queue.append((start, [start]))
    visited = set()
    visited.add(start)

    while queue:
        state, path = queue.popleft()
        m_left, c_left, boat = state

        if state == goal:
            return path

        # Generate all possible moves
        # Boat can carry 1 or 2 people
        moves = []
        for dm in range(0, 3):
            for dc in range(0, 3):
                if 1 <= dm + dc <= 2:  # Boat capacity: 1 or 2
                    moves.append((dm, dc))

        for dm, dc in moves:
            if boat == 0:  # Boat on left: move people to right
                new_state = (m_left - dm, c_left - dc, 1)
            else:          # Boat on right: move people to left
                new_state = (m_left + dm, c_left + dc, 0)

            if new_state not in visited and is_valid(new_state, total_m, total_c):
                visited.add(new_state)
                queue.append((new_state, path + [new_state]))

    return None  # No solution found


def format_solution(path, total_m, total_c):
    """Format the BFS path into a readable step-by-step solution."""
    if path is None:
        return None

    steps = []
    for i in range(len(path) - 1):
        curr = path[i]
        nxt = path[i + 1]

        dm = abs(nxt[0] - curr[0])
        dc = abs(nxt[1] - curr[1])
        direction = "→ Right" if curr[2] == 0 else "← Left"

        steps.append({
            "step": i + 1,
            "from": "Left" if curr[2] == 0 else "Right",
            "to": "Right" if curr[2] == 0 else "Left",
            "direction": direction,
            "missionaries_moved": dm,
            "cannibals_moved": dc,
            "state_after": {
                "m_left": nxt[0],
                "c_left": nxt[1],
                "m_right": total_m - nxt[0],
                "c_right": total_c - nxt[1],
                "boat": "Right" if nxt[2] == 1 else "Left"
            }
        })

    return {
        "total_steps": len(path) - 1,
        "path_cost": len(path) - 1,
        "steps": steps,
        "initial_state": {"m_left": total_m, "c_left": total_c, "m_right": 0, "c_right": 0, "boat": "Left"},
        "final_state": {"m_left": 0, "c_left": 0, "m_right": total_m, "c_right": total_c, "boat": "Right"}
    }
