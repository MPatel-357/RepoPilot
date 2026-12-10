
from collections import deque

import networkx as nx

from app.services.symbol_graph import build_symbol_graph


def analyze_symbol_impact(file_path: str, target_symbol: str) -> dict:
    """
    Find functions that directly or indirectly call a
    changed function within the same Python file.
    """
    graph_data = build_symbol_graph(file_path)
    graph = nx.DiGraph()

    for symbol in graph_data["symbols"]:
        graph.add_node(symbol["name"])

    for relationship in graph_data["relationships"]:
        graph.add_edge(
            relationship["caller"],
            relationship["callee"]
        )

    if target_symbol not in graph:
        raise ValueError(f"Symbol not found: {target_symbol}")

    reversed_graph = graph.reverse(copy=False)

    visited = {target_symbol}
    queue = deque([(target_symbol, 0, [target_symbol])])
    affected = []

    while queue:
        current, distance, path = queue.popleft()

        for dependent in sorted(reversed_graph.successors(current)):
            if dependent in visited:
                continue

            visited.add(dependent)

            next_distance = distance + 1
            next_path = path + [dependent]

            affected.append({
                "symbol": dependent,
                "distance": next_distance,
                "impact_type": (
                    "direct" if next_distance == 1 else "indirect"
                ),
                "dependency_path": next_path,
            })

            queue.append(
                (dependent, next_distance, next_path)
            )

    return {
        "target_symbol": target_symbol,
        "total_affected": len(affected),
        "affected_symbols": affected,
    }
