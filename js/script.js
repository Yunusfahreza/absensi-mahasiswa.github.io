document.addEventListener('DOMContentLoaded', () => {
    const addForm = document.getElementById('addForm');
    const tableBody = document.querySelector('#attendanceTable tbody');
    const selectedDateInput = document.getElementById('selectedDate');
    const loadDateBtn = document.getElementById('loadDate');
    const searchInput = document.getElementById('searchInput');
    const summaryContent = document.getElementById('summaryContent');
    const exportBtn = document.getElementById('exportCSV');
    const resetBtn = document.getElementById('resetData');
    const darkModeToggle = document.getElementById('darkModeToggle');
    const modal = document.getElementById('modal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    const modalSave = document.getElementById('modalSave');
    const closeModal = document.querySelector('.close');
    
    let students = JSON.parse(localStorage.getItem('students')) || [];
    let attendance = JSON.parse(localStorage.getItem('attendance')) || {};
    let currentDate = new Date().toISOString().split('T')[0]; // Tanggal hari ini
    let editMode = false;
    let editNim = null;
    
    selectedDateInput.value = currentDate;
    
    // Fungsi simpan data
    function saveData() {
        localStorage.setItem('students', JSON.stringify(students));
        localStorage.setItem('attendance', JSON.stringify(attendance));
    }
    
    // Render tabel untuk tanggal tertentu
    function renderTable(date = currentDate, filter = '') {
        tableBody.innerHTML = '';
        const filteredStudents = students.filter(s => 
            s.nim.includes(filter) || s.name.toLowerCase().includes(filter.toLowerCase())
        );
        filteredStudents.forEach(student => {
            const status = attendance[date]?.[student.nim] || 'Belum Absen';
            const row = document.createElement('tr');
            row.innerHTML = `
                <td data-label="NIM">${student.nim}</td>
                <td data-label="Nama">${student.name}</td>
                <td data-label="Status" class="status status-${status.toLowerCase().replace(' ', '')}">${status}</td>
                <td data-label="Aksi">
                    <button class="action-btn btn-hadir" onclick="updateStatus('${student.nim}', 'Hadir', '${date}')">Hadir</button>
                    <button class="action-btn btn-izin" onclick="updateStatus('${student.nim}', 'Izin', '${date}')">Izin</button>
                    <button class="action-btn btn-alfa" onclick="updateStatus('${student.nim}', 'Alfa', '${date}')">Alfa</button>
                    <button class="action-btn btn-edit" onclick="editStudent('${student.nim}')">Edit</button>
                    <button class="action-btn btn-delete" onclick="deleteStudent('${student.nim}')">Hapus</button>
                    <button class="action-btn btn-history" onclick="showHistory('${student.nim}')">Riwayat</button>
                </td>
            `;
            tableBody.appendChild(row);
        });
        renderSummary(date);
    }
    
    // Render ringkasan
    function renderSummary(date) {
        const dateAttendance = attendance[date] || {};
        const total = students.length;
        const hadir = Object.values(dateAttendance).filter(s => s === 'Hadir').length;
        const izin = Object.values(dateAttendance).filter(s => s === 'Izin').length;
        const alfa = Object.values(dateAttendance).filter(s => s === 'Alfa').length;
        const belum = total - (hadir + izin + alfa);
        const persenHadir = total > 0 ? ((hadir / total) * 100).toFixed(2) : 0;
        
        summaryContent.innerHTML = `
            <p>Total Mahasiswa: ${total}</p>
            <p>Hadir: ${hadir} (${persenHadir}%)</p>
            <p>Izin: ${izin}</p>
            <p>Alfa: ${alfa}</p>
            <p>Belum Absen: ${belum}</p>
        `;
    }
    
    // Tambah/Update mahasiswa
    addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nim = document.getElementById('nim').value.trim();
        const name = document.getElementById('name').value.trim();
        
        if (!/^\d+$/.test(nim)) {
            alert('NIM harus berupa angka!');
            return;
        }
        if (name.length < 3) {
            alert('Nama minimal 3 huruf!');
            return;
        }
        
        if (editMode) {
            const student = students.find(s => s.nim === editNim);
            if (student) {
                if (nim !== editNim && students.some(s => s.nim === nim)) {
                    alert('NIM sudah ada!');
                    return;
                }
                // Update NIM dan nama, pindah data absen jika NIM berubah
                if (nim !== editNim) {
                    Object.keys(attendance).forEach(date => {
                        if (attendance[date][editNim]) {
                            attendance[date][nim] = attendance[date][editNim];
                            delete attendance[date][editNim];
                        }
                    });
                }
                student.nim = nim;
                student.name = name;
            }
            editMode = false;
            editNim = null;
            document.querySelector('#addForm button').textContent = 'Tambah/Update';
        } else {
            if (students.some(s => s.nim === nim)) {
                alert('NIM sudah ada!');
                return;
            }
            students.push({ nim, name });
        }
        
        saveData();
        renderTable(currentDate, searchInput.value);
        addForm.reset();
    });
    
    // Update status
    window.updateStatus = (nim, newStatus, date) => {
        if (!attendance[date]) attendance[date] = {};
        attendance[date][nim] = newStatus;
        saveData();
        renderTable(date, searchInput.value);
    };
    
    // Edit mahasiswa
    window.editStudent = (nim) => {
        const student = students.find(s => s.nim === nim);
        if (student) {
            document.getElementById('nim').value = student.nim;
            document.getElementById('name').value = student.name;
            editMode = true;
            editNim = nim;
            document.querySelector('#addForm button').textContent = 'Update';
        }
    };
    
    // Hapus mahasiswa
    window.deleteStudent = (nim) => {
        if (confirm('Yakin hapus mahasiswa ini? Absen terkait juga hilang.')) {
            students = students.filter(s => s.nim !== nim);
            Object.keys(attendance).forEach(date => {
                delete attendance[date][nim];
                if (Object.keys(attendance[date]).length === 0) delete attendance[date];
            });
            saveData();
            renderTable(currentDate, searchInput.value);
        }
    };
    
    // Tampilkan riwayat
    window.showHistory = (nim) => {
        modalTitle.textContent = `Riwayat Absen untuk NIM ${nim}`;
        let historyHTML = '<table><thead><tr><th>Tanggal</th><th>Status</th></tr></thead><tbody>';
        Object.keys(attendance).sort().forEach(date => {
            const status = attendance[date][nim] || 'Belum Absen';
            historyHTML += `<tr><td>${date}</td><td class="status status-${status.toLowerCase().replace(' ', '')}">${status}</td></tr>`;
        });
        historyHTML += '</tbody></table>';
        modalBody.innerHTML = historyHTML;
        modalSave.style.display = 'none';
        modal.style.display = 'block';
    };
    
    // Muat tanggal
    loadDateBtn.addEventListener('click', () => {
        currentDate = selectedDateInput.value;
        if (!currentDate) {
            alert('Pilih tanggal!');
            return;
        }
        renderTable(currentDate, searchInput.value);
    });
    
    // Search
    searchInput.addEventListener('input', () => {
        renderTable(currentDate, searchInput.value);
    });
    
    // Sort tabel
    document.querySelectorAll('th[data-sort]').forEach(th => {
        th.addEventListener('click', () => {
            const sortKey = th.dataset.sort;
            const asc = th.textContent.includes('▲');
            students.sort((a, b) => {
                if (sortKey === 'status') {
                    const statusA = attendance[currentDate]?.[a.nim] || 'Belum Absen';
                    const statusB = attendance[currentDate]?.[b.nim] || 'Belum Absen';
                    return asc ? statusA.localeCompare(statusB) : statusB.localeCompare(statusA);
                }
                return asc ? a[sortKey].localeCompare(b[sortKey]) : b[sortKey].localeCompare(a[sortKey]);
            });
            document.querySelectorAll('th').forEach(t => t.textContent = t.textContent.replace(/ [▲▼]/, ' ▲'));
            th.textContent = th.textContent.replace(/ ▲/, asc ? ' ▼' : ' ▲');
            renderTable(currentDate, searchInput.value);
        });
    });
    
    // Export CSV
    exportBtn.addEventListener('click', () => {
        let csv = 'NIM,Nama';
        const dates = Object.keys(attendance).sort();
        dates.forEach(date => csv += `,${date}`);
        csv += '\n';
        students.forEach(student => {
            csv += `${student.nim},${student.name}`;
            dates.forEach(date => {
                csv += `,${attendance[date]?.[student.nim] || 'Belum Absen'}`;
            });
            csv += '\n';
        });
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'absensi_mahasiswa.csv';
        link.click();
    });
    
    // Reset data
    resetBtn.addEventListener('click', () => {
        if (confirm('Yakin reset semua data?')) {
            students = [];
            attendance = {};
            localStorage.clear();
            renderTable();
        }
    });
    
    // Dark mode
    darkModeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark');
    });
    
    // Modal close
    closeModal.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    window.addEventListener('click', (e) => {
        if (e.target === modal) modal.style.display = 'none';
    });
    
    // Render awal
    renderTable();
});