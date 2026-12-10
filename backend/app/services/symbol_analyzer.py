
import ast
from pathlib import Path


def analyze_symbols(file_path: str) -> dict:
    """
    Extract Python functions, classes, methods,
    and statically identifiable local function calls.
    """
    path = Path(file_path)

    if not path.is_file():
        raise FileNotFoundError(file_path)

    source = path.read_text(encoding="utf-8")
    tree = ast.parse(source, filename=str(path))

    symbols = []
    calls = []

    class SymbolVisitor(ast.NodeVisitor):
        def __init__(self):
            self.scope = []
            self.functions = []

        def visit_ClassDef(self, node):
            name = ".".join(self.scope + [node.name])

            symbols.append({
                "name": name,
                "type": "class",
                "line_start": node.lineno,
                "line_end": node.end_lineno,
            })

            self.scope.append(node.name)
            self.generic_visit(node)
            self.scope.pop()

        def visit_FunctionDef(self, node):
            self._visit_function(node, "function")

        def visit_AsyncFunctionDef(self, node):
            self._visit_function(node, "async_function")

        def _visit_function(self, node, kind):
            name = ".".join(self.scope + [node.name])

            symbol_type = (
                "method"
                if self.scope and self.scope[-1] in self.classes
                else kind
            )

            symbols.append({
                "name": name,
                "type": symbol_type,
                "line_start": node.lineno,
                "line_end": node.end_lineno,
            })

            self.scope.append(node.name)
            self.functions.append(name)

            self.generic_visit(node)

            self.functions.pop()
            self.scope.pop()

        def visit_Call(self, node):
            if self.functions:
                if isinstance(node.func, ast.Name):
                    called_name = node.func.id

                    calls.append({
                        "caller": self.functions[-1],
                        "callee": called_name,
                        "line": node.lineno,
                        "resolution": "unresolved",
                    })

            self.generic_visit(node)

        @property
        def classes(self):
            return {
                s["name"].split(".")[-1]
                for s in symbols
                if s["type"] == "class"
            }

    visitor = SymbolVisitor()
    visitor.visit(tree)

    # Resolve calls to unique top-level functions
    # in the same file. Other calls stay unresolved.
    top_level_functions = {
        s["name"]
        for s in symbols
        if "." not in s["name"]
        and s["type"] in ("function", "async_function")
    }

    for call in calls:
        if call["callee"] in top_level_functions:
            call["resolution"] = "local"

    return {
        "file": str(path),
        "total_symbols": len(symbols),
        "symbols": symbols,
        "calls": calls,
    }
