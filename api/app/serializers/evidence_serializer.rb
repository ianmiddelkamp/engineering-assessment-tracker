class EvidenceSerializer
  def self.call(evidence)
    evidence.as_json(only: %i[id note_id source_type source_ref raw_content occurred_on created_at])
  end
end
