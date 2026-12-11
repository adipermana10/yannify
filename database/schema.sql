CREATE TABLE IF NOT EXISTS playlist (
    id SERIAL PRIMARY KEY,
    judul VARCHAR(100) NOT NULL,
    artis VARCHAR(100) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    cover_path VARCHAR(255) NOT NULL
);

INSERT INTO playlist (judul, artis, file_path, cover_path) VALUES
('Borderline', 'Tame Impala', 'assets/audio/lagu1.mp3', 'assets/images/cover1.jpg'),
('Tek It', 'Cafune', 'assets/audio/lagu2.mp3', 'assets/images/cover2.jpg'),
('Langit Tak Seharusnya Biru', 'The Jansen', 'assets/audio/lagu3.mp3', 'assets/images/cover3.jpg'),
('Distant', 'Tevomxntana', 'assets/audio/lagu4.mp3', 'assets/images/cover4.jpg'),
('Heaven Sent', 'Tevomxntana', 'assets/audio/lagu5.mp3', 'assets/images/cover5.jpg'),
('Stress Relief', 'Late Night Drive Home', 'assets/audio/lagu6.mp3', 'assets/images/cover6.jpg');