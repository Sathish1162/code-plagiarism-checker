from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import ast
import difflib

app = FastAPI()


# ==========================================
# CORS
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# REQUEST MODEL
# ==========================================

class CodeRequest(BaseModel):
    code1: str
    code2: str


# ==========================================
# AST NORMALIZER
# ==========================================

class Normalizer(ast.NodeTransformer):

    def visit_Name(self, node):
        node.id = "VAR"
        return node

    def visit_arg(self, node):
        node.arg = "ARG"
        return node


# ==========================================
# CREATE FINGERPRINT
# ==========================================

def create_fingerprint(code):

    tree = ast.parse(code)

    normalizer = Normalizer()

    tree = normalizer.visit(tree)

    ast.fix_missing_locations(tree)

    return ast.dump(
        tree,
        annotate_fields=True,
        include_attributes=False
    )


# ==========================================
# TOKENIZE
# ==========================================

def tokenize_fingerprint(fingerprint):

    return (
        fingerprint
        .replace("(", " ")
        .replace(")", " ")
        .replace(",", " ")
        .split()
    )


# ==========================================
# SEQUENCE SIMILARITY
# ==========================================

def sequence_similarity(tokens1, tokens2):

    if not tokens1 or not tokens2:
        return 0

    if tokens1 == tokens2:
        return 100

    rows = len(tokens1) + 1
    cols = len(tokens2) + 1

    dp = [
        [0] * cols
        for _ in range(rows)
    ]

    for i in range(1, rows):

        for j in range(1, cols):

            if tokens1[i - 1] == tokens2[j - 1]:

                dp[i][j] = (
                    dp[i - 1][j - 1] + 1
                )

            else:

                dp[i][j] = max(
                    dp[i - 1][j],
                    dp[i][j - 1]
                )

    common = dp[-1][-1]

    return round(
        2 * common
        / (len(tokens1) + len(tokens2))
        * 100
    )


# ==========================================
# TOKEN SIMILARITY
# ==========================================

def token_similarity(tokens1, tokens2):

    if tokens1 == tokens2:
        return 100

    set1 = set(tokens1)
    set2 = set(tokens2)

    union = set1.union(set2)

    if not union:
        return 0

    intersection = set1.intersection(set2)

    return round(
        len(intersection)
        / len(union)
        * 100
    )


# ==========================================
# MATCHING PATTERNS
# ==========================================

def find_matching_patterns(tokens1, tokens2):

    matches = set(tokens1).intersection(
        set(tokens2)
    )

    ignored = {
        "Module",
        "body",
        "ctx",
        "Load",
        "Store",
        "VAR",
        "ARG"
    }

    return sorted([
        item
        for item in matches
        if item not in ignored
    ])


# ==========================================
# MATCHING CODE FRAGMENTS
# ==========================================

def find_matching_fragments(code1, code2):

    lines1 = [
        line.strip()
        for line in code1.splitlines()
        if line.strip()
    ]

    lines2 = [
        line.strip()
        for line in code2.splitlines()
        if line.strip()
    ]

    matcher = difflib.SequenceMatcher(
        None,
        lines1,
        lines2
    )

    fragments = []

    for block in matcher.get_matching_blocks():

        size = block.size

        if size >= 2:

            fragment1 = lines1[
                block.a:block.a + size
            ]

            fragment2 = lines2[
                block.b:block.b + size
            ]

            fragments.append({
                "code1": fragment1,
                "code2": fragment2,
                "lines": size
            })

    return fragments


# ==========================================
# SIMILARITY CALCULATION
# ==========================================

def calculate_similarity(code1, code2):

    fingerprint1 = create_fingerprint(code1)
    fingerprint2 = create_fingerprint(code2)

    tokens1 = tokenize_fingerprint(
        fingerprint1
    )

    tokens2 = tokenize_fingerprint(
        fingerprint2
    )

    sequence_score = sequence_similarity(
        tokens1,
        tokens2
    )

    token_score = token_similarity(
        tokens1,
        tokens2
    )

    final_score = (
        sequence_score * 0.8
        + token_score * 0.2
    )

    return {
        "final": round(final_score),
        "sequence": sequence_score,
        "token": token_score,
        "tokens1": tokens1,
        "tokens2": tokens2
    }


# ==========================================
# RISK LEVEL
# ==========================================

def get_risk_level(score):

    if score >= 80:
        return "High Similarity"

    elif score >= 50:
        return "Medium Similarity"

    return "Low Similarity"


# ==========================================
# HOME
# ==========================================

@app.get("/")
def home():

    return {
        "message":
        "Code Plagiarism Checker API is running"
    }


# ==========================================
# ANALYZE
# ==========================================

@app.post("/analyze")
def analyze_code(request: CodeRequest):

    try:

        result = calculate_similarity(
            request.code1,
            request.code2
        )

        similarity = result["final"]

        matching_patterns = (
            find_matching_patterns(
                result["tokens1"],
                result["tokens2"]
            )
        )

        matching_fragments = (
            find_matching_fragments(
                request.code1,
                request.code2
            )
        )

        return {

            "similarity": similarity,

            "risk": get_risk_level(
                similarity
            ),

            "sequence_similarity":
                result["sequence"],

            "token_similarity":
                result["token"],

            "matching_patterns":
                matching_patterns,

            "matching_pattern_count":
                len(matching_patterns),

            "matching_fragments":
                matching_fragments,

            "matching_fragment_count":
                len(matching_fragments),

            "code1_fingerprint_size":
                len(result["tokens1"]),

            "code2_fingerprint_size":
                len(result["tokens2"])
        }

    except SyntaxError:

        return {
            "error":
            "Invalid Python code. Please check the syntax."
        }

    except Exception as error:

        return {
            "error": str(error)
        }