import unittest

from backend.fasta import (
    MAX_FASTA_FILE_SIZE_BYTES,
    analyze_fasta,
    parse_fasta,
    validate_fasta_file_size,
    validate_fasta_filename,
)


class FastaParsingTests(unittest.TestCase):
    def test_analyzes_single_dna_record_and_preserves_metadata(self) -> None:
        records = analyze_fasta(">gene1 enzyme description\nATGC\n")

        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["id"], "gene1")
        self.assertEqual(records[0]["description"], "enzyme description")
        self.assertEqual(records[0]["analysis"]["input_type"], "DNA")
        self.assertEqual(records[0]["analysis"]["gc_content"], 50.0)

    def test_analyzes_rna_without_losing_its_input_type(self) -> None:
        analysis = analyze_fasta(">rna transcript\nAUGC\n")[0]["analysis"]

        self.assertEqual(analysis["input_type"], "RNA")
        self.assertEqual(analysis["input_sequence"], "AUGC")
        self.assertEqual(analysis["sequence"], "ATGC")
        self.assertEqual(analysis["transcribed_rna"], "AUGC")

    def test_parses_multiple_multiline_records_including_duplicate_ids(self) -> None:
        records = parse_fasta(
            ">same first description\nAT\nGC\n>same second description\n"
            "A T\n G C \n"
        )

        self.assertEqual([record.sequence_id for record in records], ["same", "same"])
        self.assertEqual(
            [record.description for record in records],
            ["first description", "second description"],
        )
        self.assertEqual([record.sequence for record in records], ["ATGC", "ATGC"])

    def test_accepts_all_supported_extensions_case_insensitively(self) -> None:
        for extension in (".fasta", ".fa", ".fna", ".fas"):
            with self.subTest(extension=extension):
                validate_fasta_filename(f"sequences{extension.upper()}")

    def test_rejects_unsupported_extensions(self) -> None:
        with self.assertRaisesRegex(ValueError, "Unsupported FASTA file extension"):
            validate_fasta_filename("sequences.txt")

    def test_rejects_empty_file_and_malformed_or_empty_headers(self) -> None:
        for contents, message in (
            ("", "empty"),
            ("ATGC", "Expected a FASTA header"),
            (">  \nATGC", "missing an identifier"),
            (">record\n\n>next\nATGC", "has no sequence data"),
        ):
            with self.subTest(contents=contents):
                with self.assertRaisesRegex(ValueError, message):
                    parse_fasta(contents)

    def test_rejects_invalid_bases_and_mixed_dna_rna(self) -> None:
        with self.assertRaisesRegex(ValueError, "invalid nucleotide 'N'"):
            parse_fasta(">record\nATGN\n")
        with self.assertRaisesRegex(ValueError, "cannot mix DNA and RNA"):
            parse_fasta(">record\nATGU\n")

    def test_validates_file_size_and_analyzes_a_large_record(self) -> None:
        sequence = "ATGC" * 25_000
        records = analyze_fasta(f">large record\n{sequence}\n")

        self.assertEqual(records[0]["analysis"]["length"], len(sequence))
        self.assertEqual(records[0]["analysis"]["gc_content"], 50.0)
        with self.assertRaisesRegex(ValueError, "1 MB upload limit"):
            validate_fasta_file_size(MAX_FASTA_FILE_SIZE_BYTES + 1)
        validate_fasta_file_size(MAX_FASTA_FILE_SIZE_BYTES)


if __name__ == "__main__":
    unittest.main()
