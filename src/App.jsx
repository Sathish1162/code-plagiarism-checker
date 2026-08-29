import { useState } from "react";
import "./App.css";

function App() {
  const [code1, setCode1] = useState("");
  const [code2, setCode2] = useState("");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function analyzeCode() {
    if (!code1.trim() || !code2.trim()) {
      alert("Please enter code in both boxes.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/analyze",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            code1,
            code2,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Server returned ${response.status}`
        );
      }

      const data = await response.json();

      console.log("Backend response:", data);

      setResult(data);

    } catch (error) {

      console.error(error);

      setResult({
        error:
          "Could not connect to Python server."
      });

    } finally {

      setLoading(false);

    }
  }


  function clearAll() {

    setCode1("");
    setCode2("");
    setResult(null);

  }


  function getRiskClass(risk) {

    if (!risk) return "";

    if (risk.includes("High")) {
      return "high-risk";
    }

    if (risk.includes("Medium")) {
      return "medium-risk";
    }

    return "low-risk";
  }


  return (

    <div className="app">

      <header>

        <h1>
          🔍 Code Plagiarism Checker
        </h1>

        <p>
          Compare two Python programs and
          detect similarities
        </p>

      </header>


      <main>

        {/* CODE EDITORS */}

        <div className="code-container">

          <div className="code-box">

            <h2>
              Code Submission 1
            </h2>

            <textarea
              placeholder="Paste your first Python code here..."
              value={code1}
              onChange={(e) =>
                setCode1(e.target.value)
              }
            />

            <small>
              {code1.length} characters
            </small>

          </div>


          <div className="code-box">

            <h2>
              Code Submission 2
            </h2>

            <textarea
              placeholder="Paste your second Python code here..."
              value={code2}
              onChange={(e) =>
                setCode2(e.target.value)
              }
            />

            <small>
              {code2.length} characters
            </small>

          </div>

        </div>


        {/* BUTTONS */}

        <div className="button-container">

          <button
            className="analyze-btn"
            onClick={analyzeCode}
            disabled={loading}
          >

            {loading
              ? "Analyzing..."
              : "Analyze Code"}

          </button>


          <button
            className="clear-btn"
            onClick={clearAll}
          >
            Clear
          </button>

        </div>


        {/* LOADING */}

        {loading && (

          <div className="loading">

            🔎 Analyzing code...

          </div>

        )}


        {/* ERROR */}

        {result?.error && (

          <div className="result error">

            <h2>
              ⚠️ Error
            </h2>

            <p>
              {result.error}
            </p>

          </div>

        )}


        {/* REPORT */}

        {result &&
          !result.error &&
          !loading && (

          <div className="result">

            <h2>
              📊 Plagiarism Analysis Report
            </h2>


            {/* SCORE */}

            <div className="score">

              <span className="score-number">

                {result.similarity ?? 0}%

              </span>

              <span className="score-label">

                Overall Similarity

              </span>

            </div>


            {/* RISK */}

            <div
              className={`risk ${getRiskClass(
                result.risk
              )}`}
            >

              <h3>
                {result.risk}
              </h3>

            </div>


            {/* METRICS */}

            <div className="analysis-grid">

              <div className="analysis-card">

                <h4>
                  Sequence Similarity
                </h4>

                <p>
                  {result.sequence_similarity ?? 0}%
                </p>

              </div>


              <div className="analysis-card">

                <h4>
                  Token Similarity
                </h4>

                <p>
                  {result.token_similarity ?? 0}%
                </p>

              </div>


              <div className="analysis-card">

                <h4>
                  Matching Patterns
                </h4>

                <p>
                  {result.matching_pattern_count ?? 0}
                </p>

              </div>

            </div>


            {/* MATCHING PATTERNS */}

            <div className="patterns">

              <h3>
                🔎 Matching Code Patterns
              </h3>

              {Array.isArray(
                result.matching_patterns
              ) &&
              result.matching_patterns.length > 0 ? (

                <ul>

                  {result.matching_patterns.map(
                    (pattern, index) => (

                      <li key={index}>
                        {pattern}
                      </li>

                    )
                  )}

                </ul>

              ) : (

                <p>
                  No significant patterns found.
                </p>

              )}

            </div>


            {/* MATCHING FRAGMENTS */}

            <div className="fragments">

              <h3>
                🧩 Matching Code Fragments
              </h3>

              {Array.isArray(
                result.matching_fragments
              ) &&
              result.matching_fragments.length > 0 ? (

                result.matching_fragments.map(
                  (fragment, index) => (

                    <div
                      className="fragment"
                      key={index}
                    >

                      <h4>
                        Match {index + 1}
                        {" "}
                        ({fragment.lines} lines)
                      </h4>


                      <div className="fragment-grid">

                        <div>

                          <h5>
                            Submission 1
                          </h5>

                          <pre>
                            {fragment.code1.join(
                              "\n"
                            )}
                          </pre>

                        </div>


                        <div>

                          <h5>
                            Submission 2
                          </h5>

                          <pre>
                            {fragment.code2.join(
                              "\n"
                            )}
                          </pre>

                        </div>

                      </div>

                    </div>

                  )
                )

              ) : (

                <p>
                  No matching code fragments
                  found.
                </p>

              )}

            </div>


            {/* FINGERPRINT */}

            <div className="structures">

              <h3>
                🧬 Code Fingerprint
              </h3>

              <div className="fingerprint-grid">

                <div>

                  <span>
                    Code 1
                  </span>

                  <strong>
                    {result.code1_fingerprint_size ?? 0}
                  </strong>

                </div>


                <div>

                  <span>
                    Code 2
                  </span>

                  <strong>
                    {result.code2_fingerprint_size ?? 0}
                  </strong>

                </div>

              </div>

            </div>


            {/* INTERPRETATION */}

            <div className="interpretation">

              <h3>
                💡 Interpretation
              </h3>

              {result.similarity >= 80 && (

                <p>
                  High structural similarity
                  detected. Review the matching
                  fragments for potential copied
                  code.
                </p>

              )}

              {result.similarity >= 50 &&
                result.similarity < 80 && (

                <p>
                  The programs share several
                  structural characteristics.
                  Further review is recommended.
                </p>

              )}

              {result.similarity < 50 && (

                <p>
                  The programs have relatively
                  low structural similarity.
                </p>

              )}

            </div>

          </div>

        )}

      </main>

    </div>
  );
}

export default App;