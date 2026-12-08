import unittest

from backend.analyzer import analyze_dna


class AnalyzeDnaTests(unittest.TestCase):
    def test_returns_composition_gc_content_and_complement(self) -> None:
        result = analyze_dna("ATGCGC")

        self.assertEqual(result["type"], "DNA")
        self.assertEqual(result["length"], 6)
        self.assertEqual(result["gc_content"], 66.67)
        self.assertEqual(result["counts"], {"A": 1, "T": 1, "G": 2, "C": 2})
        self.assertEqual(result["complement"], "TACGCG")

    def test_returns_detailed_sequence_statistics_and_translation(self) -> None:
        result = analyze_dna("ATGCGTTAA")

        self.assertEqual(result["at_content"], 66.67)
        self.assertEqual(result["gc_skew"], 33.33)
        self.assertEqual(result["at_skew"], 0)
        self.assertEqual(result["reverse_complement"], "TTAACGCAT")
        self.assertEqual(result["transcribed_rna"], "AUGCGUUAA")
        self.assertEqual(sum(result["dinucleotide_counts"].values()), 8)
        self.assertEqual(result["gc_windows"], [{"start": 1, "end": 9, "gc_content": 33.33}])
        self.assertEqual(
            [(codon["codon"], codon["amino_acid"], codon["amino_acid_name"]) for codon in result["codons"]],
            [("ATG", "M", "Methionine"), ("CGT", "R", "Arginine"), ("TAA", "*", "Stop")],
        )
        self.assertTrue(result["codons"][0]["is_start"])
        self.assertTrue(result["codons"][-1]["is_stop"])
        self.assertEqual(result["reading_frames"]["+1"]["protein"], "MR*")
        self.assertEqual(result["reading_frames"]["+1"]["start_count"], 1)
        self.assertEqual(result["reading_frames"]["+1"]["stop_count"], 1)
        self.assertEqual(len(result["reading_frames"]), 6)
        self.assertEqual(len(result["codon_usage"]), 64)

    def test_skew_is_defined_when_a_base_pair_group_is_absent(self) -> None:
        result = analyze_dna("AAAA")

        self.assertEqual(result["gc_content"], 0)
        self.assertEqual(result["gc_skew"], 0)
        self.assertEqual(result["at_skew"], 100)
        self.assertEqual(result["gc_windows"], [{"start": 1, "end": 4, "gc_content": 0.0}])

    def test_gc_windows_use_the_requested_sliding_window_size(self) -> None:
        result = analyze_dna("G" * 250, window_size=100)

        self.assertEqual(
            result["gc_windows"],
            [
                {"start": 1, "end": 100, "gc_content": 100.0},
                {"start": 51, "end": 150, "gc_content": 100.0},
                {"start": 101, "end": 200, "gc_content": 100.0},
                {"start": 151, "end": 250, "gc_content": 100.0},
            ],
        )

    def test_rejects_unsupported_gc_window_size(self) -> None:
        with self.assertRaisesRegex(ValueError, "50, 100, or 200 bp"):
            analyze_dna("ATGC", window_size=75)

    def test_normalizes_lowercase_sequence(self) -> None:
        result = analyze_dna("atgc")

        self.assertEqual(result["sequence"], "ATGC")
        self.assertEqual(result["complement"], "TACG")

    def test_rejects_empty_sequence(self) -> None:
        with self.assertRaisesRegex(ValueError, "cannot be empty"):
            analyze_dna("")

    def test_rejects_non_dna_bases(self) -> None:
        with self.assertRaisesRegex(ValueError, "only A, T, G, and C"):
            analyze_dna("ATGU")


if __name__ == "__main__":
    unittest.main()
