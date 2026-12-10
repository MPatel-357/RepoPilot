
from pathlib import Path

import networkx as nx

from app.services.symbol_analyzer import analyze_symbols


def build_symbol_graph(file_path: str) -> dict:
    """
    Build a directed graph of symbols and simple
    statically resolved local function calls.

    An edge A -> B means function A calls function B.
    """
    analysis = analyze_symbols(file_path)
    graph = nx.DiGraph()

    # Add the discovered symbols as graph nodes.
    for symbol in analysis["symbols"]:
        graph.add_node(
            symbol["name"],
            type=symbol["type"],
            line_start=symbol["line_start"],
            line_end=symbol["line_end"],
        )

    # Add call relationships when resolution succeeded.
    for call in analysis["calls"]:
        caller = call["caller"]
        callee = call["callee"]

        if (
            call["resolution"] == "local"
            and caller in graph
            and callee in graph
        ):
            graph.add_edge(caller, callee)

    return {
        "file": str(Path(file_path)),
        "total_symbols": graph.number_of_nodes(),
        "total_relationships": graph.number_of_edges(),
        "symbols": [
            {"name": name, **data}
            for name, data in graph.nodes(data=True)
        ],
        "relationships": [
            {"caller": caller, "callee": callee}
            for caller, callee in graph.edges
        ],
    }
